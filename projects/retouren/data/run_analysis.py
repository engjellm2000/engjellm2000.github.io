"""
Lädt orders.csv und returns.csv in SQLite, führt analysis.sql aus und schreibt
  - results.json  : alle KPI-Ergebnisse (Grundlage für die Zahlen in der Fallstudie)
  - ../dashboard-data.js : kompakte Daten für das interaktive Dashboard
Außerdem: Modellrechnung für den Soll-Prozess (klar als Annahme gekennzeichnet).
"""
import csv
import json
import re
import sqlite3
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
db = sqlite3.connect(":memory:")


def load(name, table):
    with open(HERE / name, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    cols = list(rows[0].keys())
    db.execute(f"CREATE TABLE {table} ({', '.join(cols)})")
    db.executemany(f"INSERT INTO {table} VALUES ({', '.join('?' * len(cols))})", [list(r.values()) for r in rows])
    return rows


orders = load("orders.csv", "orders")
returns = load("returns.csv", "returns")
db.execute("UPDATE orders SET orders = CAST(orders AS INTEGER)")
db.execute("UPDATE returns SET customer_contacts = CAST(customer_contacts AS INTEGER), order_value_eur = CAST(order_value_eur AS REAL)")

sql = (HERE / "analysis.sql").read_text(encoding="utf-8")
results = {}
for block in re.split(r"\n(?=-- name: )", sql):
    m = re.match(r"-- name: (\w+)", block)
    if not m:
        db.executescript(block)  # view definition
        continue
    cur = db.execute(block)
    names = [d[0] for d in cur.description]
    results[m.group(1)] = [dict(zip(names, row)) for row in cur.fetchall()]

# ---- Modellrechnung Soll-Prozess (Annahmen, keine Messung) -----------------
# Annahmen: Label sofort im Portal (0 Tage), Prüfung spätestens 1 Werktag nach Eingang,
# Erstattung täglich automatisch 1 Tag nach Prüfung; Transportzeit unverändert.
# Kundennachfragen folgen demselben Zusammenhang wie im Ist (0,05 + 0,10 je Tag über 7 Tagen).
def days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days

soll_totals, soll_contacts = [], []
for r in returns:
    transit = days(r["label_sent_date"], r["received_date"])
    total = 0 + transit + 1 + 1
    soll_totals.append(total)
    soll_contacts.append(0.05 + 0.10 * max(0, total - 7))
ist_contacts = sum(int(r["customer_contacts"]) for r in returns)
results["soll_model"] = {
    "avg_days_to_refund": round(sum(soll_totals) / len(soll_totals), 1),
    "pct_over_14_days": round(100 * sum(t > 14 for t in soll_totals) / len(soll_totals), 1),
    "expected_contacts_total": round(sum(soll_contacts)),
    "contacts_reduction_pct": round(100 * (1 - sum(soll_contacts) / ist_contacts), 0),
}

# Quick Win (nur Prozessänderung): Erstattung täglich, 1 Tag nach Prüfung; alles andere wie im Ist.
qw = [days(r["request_date"], r["inspected_date"]) + 1 for r in returns]
qw_contacts = sum(0.05 + 0.10 * max(0, t - 7) for t in qw)
results["quickwin_model"] = {
    "avg_days_to_refund": round(sum(qw) / len(qw), 1),
    "pct_over_14_days": round(100 * sum(t > 14 for t in qw) / len(qw), 1),
    "expected_contacts_total": round(qw_contacts),
    "contacts_reduction_pct": round(100 * (1 - qw_contacts / ist_contacts), 0),
}

(HERE / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

# ---- Kompakte Dashboard-Daten ----------------------------------------------
cats = sorted({r["category"] for r in orders})
chans = sorted({r["channel"] for r in orders})
reasons = [x["reason"] for x in results["reasons"]]
months = sorted({r["month"] for r in orders})
rows = []
for r in returns:
    rows.append([
        months.index(r["order_date"][:7]), cats.index(r["category"]), chans.index(r["channel"]), reasons.index(r["reason"]),
        days(r["request_date"], r["label_sent_date"]), days(r["label_sent_date"], r["received_date"]),
        days(r["received_date"], r["inspected_date"]), days(r["inspected_date"], r["refunded_date"]),
        int(r["customer_contacts"]),
    ])
ord_rows = [[months.index(o["month"]), cats.index(o["category"]), chans.index(o["channel"]), int(o["orders"])] for o in orders]
payload = {"months": months, "categories": cats, "channels": chans, "reasons": reasons,
           "returns": rows, "orders": ord_rows,
           "fields": ["month", "category", "channel", "reason", "d_label", "d_transit", "d_inspection", "d_refund", "contacts"]}
(HERE.parent / "dashboard-data.js").write_text(
    "// Synthetische Daten, erzeugt von data/run_analysis.py\nwindow.RETURNS_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8")

print(json.dumps({k: results[k] for k in ["kpi_overview", "steps", "contacts_by_bucket", "rate_by_category", "weekday_refunds", "defects_by_category", "soll_model", "quickwin_model"]}, ensure_ascii=False, indent=1))
print(json.dumps(results["by_month"], ensure_ascii=False))
print(json.dumps(results["reasons"], ensure_ascii=False))
