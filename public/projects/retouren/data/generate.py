"""
Synthetischer Datensatz für die Fallstudie "Retourenprozess im Online-Handel".

Fiktives Unternehmen: Hauswerk Versand GmbH (fiktiv), Online-Händler für Werkzeug,
Garten und Haushalt mit eigenem Shop und Verkauf über Marktplätze.

ALLE DATEN SIND SYNTHETISCH. Sie bilden typische Muster eines manuellen
Retourenprozesses nach (Rückstau nach Weihnachten, wöchentlicher Erstattungslauf,
mehr Kundennachfragen bei langer Wartezeit). Es sind keine echten Unternehmensdaten.

Aufruf:  python generate.py        (deterministisch, Seed 2026)
Ausgabe: orders.csv, returns.csv
"""
import csv
import math
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(2026)
OUT = Path(__file__).parent

YEAR = 2026
BASE_ORDERS = 6500  # Bestellungen pro Monat (Basis)
SEASON = {1: 1.10, 2: 0.85, 3: 0.95, 4: 1.05, 5: 1.10, 6: 1.00, 7: 0.90, 8: 0.90, 9: 0.95, 10: 1.00, 11: 1.35, 12: 1.45}

CATEGORIES = {
    #  name             share  return rate  mean order value (EUR)
    "Elektrowerkzeug": (0.25, 0.090, 165),
    "Handwerkzeug":    (0.20, 0.050, 42),
    "Garten":          (0.20, 0.080, 78),
    "Haushalt":        (0.20, 0.070, 55),
    "Zubehör":         (0.15, 0.040, 24),
}
CHANNELS = {"Onlineshop": (0.60, 1.00), "Marktplatz": (0.40, 1.20)}  # share, return-rate factor

REASONS = ["Gefällt nicht / passt nicht", "Defekt / beschädigt", "Falscher Artikel geliefert",
           "Beschreibung ungenau", "Lieferung zu spät", "Anderswo günstiger"]
REASON_WEIGHTS = {
    "Elektrowerkzeug": [25, 30, 10, 20, 8, 7],
    "Handwerkzeug":    [35, 15, 15, 20, 8, 7],
    "Garten":          [35, 20, 10, 18, 10, 7],
    "Haushalt":        [40, 15, 12, 18, 8, 7],
    "Zubehör":         [30, 10, 25, 25, 5, 5],
}
PAYMENTS = (["Kreditkarte", "PayPal", "Rechnung", "Vorkasse"], [30, 35, 25, 10])


def next_weekday(d: date) -> date:
    while d.weekday() >= 5:
        d += timedelta(days=1)
    return d


def next_friday(d: date) -> date:
    return d + timedelta(days=(4 - d.weekday()) % 7)


def poisson(lam: float) -> int:
    l, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= random.random()
        if p <= l:
            return k
        k += 1


orders_rows, returns_rows = [], []
rid = 0
for month in range(1, 13):
    days_in_month = (date(YEAR + (month == 12), month % 12 + 1, 1) - timedelta(days=1)).day
    for cat, (share, rate, mean_value) in CATEGORIES.items():
        for ch, (ch_share, ch_factor) in CHANNELS.items():
            n_orders = round(BASE_ORDERS * SEASON[month] * share * ch_share * random.uniform(0.95, 1.05))
            orders_rows.append({"month": f"{YEAR}-{month:02d}", "category": cat, "channel": ch, "orders": n_orders})
            n_returns = round(n_orders * rate * ch_factor * random.uniform(0.9, 1.1))
            for _ in range(n_returns):
                rid += 1
                order_date = date(YEAR, month, random.randint(1, days_in_month))
                reason = random.choices(REASONS, REASON_WEIGHTS[cat])[0]
                value = round(random.lognormvariate(math.log(mean_value), 0.45), 2)

                # --- IST-Prozess -------------------------------------------------
                request = order_date + timedelta(days=random.randint(2, 14))
                # Kundenservice beantwortet die E-Mail und schickt das Retourenlabel (Werktage)
                label = next_weekday(request + timedelta(days=random.choice([0, 1, 1, 2, 2, 3, 4])))
                shipped = label + timedelta(days=random.choice([0, 1, 1, 2, 2, 3, 4]))
                received = next_weekday(shipped + timedelta(days=random.randint(1, 2)))
                # Rückstau in der Retourenannahme, besonders nach dem Weihnachtsgeschäft
                backlog = {1: 5, 2: 2, 12: 3, 11: 1}.get(received.month, 0)
                inspected = next_weekday(received + timedelta(days=random.randint(1, 4) + backlog))
                if reason == "Defekt / beschädigt":  # Rückfrage / Teilgutschrift per E-Mail
                    inspected = next_weekday(inspected + timedelta(days=random.randint(1, 4)))
                condition = random.choices(["A", "B", "C"], [70, 20, 10] if reason != "Defekt / beschädigt" else [15, 35, 50])[0]
                # Buchhaltung erstattet in einem wöchentlichen Lauf (freitags); manchmal wird ein Lauf verpasst
                refunded = next_friday(inspected + timedelta(days=1))
                if random.random() < 0.12:
                    refunded += timedelta(days=7)

                total_days = (refunded - request).days
                contacts = poisson(0.05 + 0.10 * max(0, total_days - 7))

                returns_rows.append({
                    "return_id": f"R{rid:05d}",
                    "order_date": order_date.isoformat(),
                    "request_date": request.isoformat(),
                    "label_sent_date": label.isoformat(),
                    "shipped_date": shipped.isoformat(),
                    "received_date": received.isoformat(),
                    "inspected_date": inspected.isoformat(),
                    "refunded_date": refunded.isoformat(),
                    "category": cat,
                    "channel": ch,
                    "reason": reason,
                    "order_value_eur": f"{value:.2f}",
                    "payment_method": random.choices(*PAYMENTS)[0],
                    "condition": condition,
                    "customer_contacts": contacts,
                })

returns_rows.sort(key=lambda r: r["request_date"])
for path, rows in [(OUT / "orders.csv", orders_rows), (OUT / "returns.csv", returns_rows)]:
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

print(f"orders.csv: {len(orders_rows)} Zeilen, {sum(r['orders'] for r in orders_rows)} Bestellungen")
print(f"returns.csv: {len(returns_rows)} Retouren")
