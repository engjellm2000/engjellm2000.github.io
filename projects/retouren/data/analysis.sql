-- =====================================================================
-- Retourenprozess im Online-Handel: KPI-Analyse (SQLite-Dialekt)
-- Tabellen: orders(month, category, channel, orders)
--           returns(return_id, ..., request_date, label_sent_date, shipped_date,
--                   received_date, inspected_date, refunded_date, category,
--                   channel, reason, order_value_eur, payment_method,
--                   condition, customer_contacts)
-- Alle Daten sind synthetisch (siehe generate.py).
-- =====================================================================

-- Hilfsview: Durchlaufzeiten je Prozessschritt in Tagen
CREATE VIEW IF NOT EXISTS return_times AS
SELECT
  r.*,
  substr(r.order_date, 1, 7)                                           AS month,   -- Bestellmonat (Kohorte)
  julianday(label_sent_date) - julianday(request_date)                  AS d_label,      -- Anmeldung -> Label erhalten
  julianday(received_date)   - julianday(label_sent_date)               AS d_transit,    -- Label -> Wareneingang
  julianday(inspected_date)  - julianday(received_date)                 AS d_inspection, -- Wareneingang -> Prüfung
  julianday(refunded_date)   - julianday(inspected_date)                AS d_refund,     -- Prüfung -> Erstattung
  julianday(refunded_date)   - julianday(request_date)                  AS d_total
FROM returns r;

-- name: kpi_overview
-- Retourenquote, Durchlaufzeit, Anteil > 14 Tage, Kundennachfragen
SELECT
  (SELECT COUNT(*) FROM returns)                                         AS returns,
  (SELECT SUM(orders) FROM orders)                                       AS orders,
  ROUND(100.0 * (SELECT COUNT(*) FROM returns) / (SELECT SUM(orders) FROM orders), 1) AS return_rate_pct,
  ROUND(AVG(d_total), 1)                                                 AS avg_days_to_refund,
  ROUND(AVG(d_inspection + d_refund), 1)                                 AS avg_internal_days,  -- Wareneingang -> Erstattung (intern steuerbar)
  ROUND(100.0 * SUM(d_total > 14) / COUNT(*), 1)                         AS pct_over_14_days,
  ROUND(AVG(customer_contacts), 2)                                       AS contacts_per_return,
  SUM(customer_contacts)                                                 AS contacts_total
FROM return_times;

-- name: steps
-- Durchschnittliche Dauer je Prozessschritt
SELECT
  ROUND(AVG(d_label), 1)      AS label,
  ROUND(AVG(d_transit), 1)    AS transit,
  ROUND(AVG(d_inspection), 1) AS inspection,
  ROUND(AVG(d_refund), 1)     AS refund
FROM return_times;

-- name: by_month
-- Monatlicher Verlauf der Durchlaufzeit bis zur Erstattung
SELECT month, COUNT(*) AS returns, ROUND(AVG(d_total), 1) AS avg_days,
       ROUND(AVG(d_inspection), 1) AS avg_inspection
FROM return_times
GROUP BY month ORDER BY month;

-- name: reasons
-- Retourengründe nach Häufigkeit
SELECT reason, COUNT(*) AS n, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM returns), 1) AS pct
FROM returns GROUP BY reason ORDER BY n DESC;

-- name: rate_by_category
-- Retourenquote je Kategorie
SELECT o.category,
       ROUND(100.0 * (SELECT COUNT(*) FROM returns r WHERE r.category = o.category) / SUM(o.orders), 1) AS return_rate_pct
FROM orders o GROUP BY o.category ORDER BY return_rate_pct DESC;

-- name: contacts_by_bucket
-- Kundennachfragen ("Wo bleibt meine Erstattung?") nach Wartezeit
SELECT CASE
         WHEN d_total <= 7  THEN '1 | bis 7 Tage'
         WHEN d_total <= 14 THEN '2 | 8-14 Tage'
         WHEN d_total <= 21 THEN '3 | 15-21 Tage'
         ELSE                    '4 | über 21 Tage'
       END AS bucket,
       COUNT(*) AS returns,
       ROUND(AVG(customer_contacts), 2) AS contacts_per_return
FROM return_times GROUP BY bucket ORDER BY bucket;

-- name: weekday_refunds
-- An welchem Wochentag wird erstattet? (0 = Sonntag ... 5 = Freitag)
SELECT strftime('%w', refunded_date) AS weekday, COUNT(*) AS n
FROM returns GROUP BY weekday ORDER BY weekday;

-- name: defects_by_category
-- Defektquote unter den Retouren je Kategorie (Hinweis für Qualität/Einkauf)
SELECT category,
       ROUND(100.0 * SUM(reason = 'Defekt / beschädigt') / COUNT(*), 1) AS pct_defect
FROM returns GROUP BY category ORDER BY pct_defect DESC;
