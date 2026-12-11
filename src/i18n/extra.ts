// Texts for the live lab, the GitHub metrics and the command palette.
/* eslint-disable */
export const L = {
  de: {
    idle: "bereit", running: "läuft …", done: "fertig",
    req: "POST /v1/checkout · Idempotency-Key k_7f3a",
    http: "leitet weiter an checkout (HTTP, Session geprüft)",
    webhook: "Webhook payment.captured vom Zahlungsanbieter",
    dup: "derselbe Webhook kommt ein zweites Mal",
    dupok: "gleicher Key, gleicher Inhalt → gespeicherte Antwort, keine zweite Buchung ✓",
    fraudrule: "Regel: 5. Bestellung in 1 Stunde → zur Prüfung",
    held: "Bestellung angehalten, keine Zahlung angefordert. Ein Admin entscheidet in der Prüfqueue.",
    mail: "E-Mail mit Rechnung an den Kunden in der Warteschlange",
    paid: "Bestellung bezahlt · Saga abgeschlossen ✓",
    metric: "Metriken aktualisiert",
  },
  en: {
    idle: "ready", running: "running …", done: "done",
    req: "POST /v1/checkout · Idempotency-Key k_7f3a",
    http: "forwards to checkout (HTTP, session verified)",
    webhook: "webhook payment.captured from the payment provider",
    dup: "the same webhook arrives a second time",
    dupok: "same key, same body → stored response, no second charge ✓",
    fraudrule: "rule: 5th order within 1 hour → review",
    held: "order held, no payment requested. An admin decides in the review queue.",
    mail: "invoice email to the customer queued",
    paid: "order paid · saga complete ✓",
    metric: "metrics updated",
  },
  sq: {
    idle: "gati", running: "në ekzekutim …", done: "përfundoi",
    req: "POST /v1/checkout · Idempotency-Key k_7f3a",
    http: "e përcjell te checkout (HTTP, sesioni i verifikuar)",
    webhook: "webhook payment.captured nga ofruesi i pagesave",
    dup: "i njëjti webhook vjen për herë të dytë",
    dupok: "i njëjti çelës, e njëjta përmbajtje → përgjigje e ruajtur, pa pagesë të dytë ✓",
    fraudrule: "rregull: porosia e 5-të brenda 1 ore → për kontroll",
    held: "porosia u ndal, nuk u kërkua pagesë. Një admin vendos në radhën e kontrollit.",
    mail: "email me faturë për klientin në radhë",
    paid: "porosia u pagua · saga përfundoi ✓",
    metric: "metrikat u përditësuan",
  },
};

export const LT = {
  de: { other: "Andere", live: "Sprachen über alle Repositories · live von GitHub", stat: "Sprachen über alle Repositories · Stand Dezember 2026", ago: (d: number) => d === 0 ? "heute aktualisiert" : d === 1 ? "gestern aktualisiert" : `vor ${d} Tagen aktualisiert`, size: "Code" },
  en: { other: "Other", live: "Languages across all repositories · live from GitHub", stat: "Languages across all repositories · as of December 2026", ago: (d: number) => d === 0 ? "updated today" : d === 1 ? "updated yesterday" : `updated ${d} days ago`, size: "code" },
  sq: { other: "Të tjera", live: "Gjuhët në të gjitha repository-t · drejtpërdrejt nga GitHub", stat: "Gjuhët në të gjitha repository-t · gjendja dhjetor 2026", ago: (d: number) => d === 0 ? "përditësuar sot" : d === 1 ? "përditësuar dje" : `përditësuar para ${d} ditësh`, size: "kod" },
};

export const CL = {
  de: { go: "Gehe zu", open: "Öffnen", dl: "Download", act: "Aktion", work: "Projekte", skills: "Kompetenzen", about: "Über mich", contact: "Kontakt", case: "Retouren-Fallstudie (Business-Analyse)", cvde: "Lebenslauf Deutsch", cven: "Lebenslauf Englisch", cvsq: "Lebenslauf Albanisch", cvba: "Lebenslauf Business Analyst", mail: "E-Mail-Adresse kopieren", copied: "Kopiert: engjellm2000@gmail.com", sim: "Bestellung im Live-System simulieren", thesis: "Bachelorarbeit: Dienstleistungs-Marktplatz", lang: "Sprache", none: "Nichts gefunden" },
  en: { go: "Go to", open: "Open", dl: "Download", act: "Action", work: "Projects", skills: "Skills", about: "About", contact: "Contact", case: "Returns case study (business analysis)", cvde: "CV German", cven: "CV English", cvsq: "CV Albanian", cvba: "CV Business Analyst", mail: "Copy email address", copied: "Copied: engjellm2000@gmail.com", sim: "Simulate an order in the live system", thesis: "Bachelor thesis: services marketplace", lang: "Language", none: "Nothing found" },
  sq: { go: "Shko te", open: "Hap", dl: "Shkarko", act: "Veprim", work: "Projektet", skills: "Aftësitë", about: "Rreth meje", contact: "Kontakti", case: "Studimi i kthimeve (analizë biznesi)", cvde: "CV në gjermanisht", cven: "CV në anglisht", cvsq: "CV në shqip", cvba: "CV Business Analyst", mail: "Kopjo adresën e emailit", copied: "U kopjua: engjellm2000@gmail.com", sim: "Simulo një porosi në sistemin live", thesis: "Punimi i diplomës: treg shërbimesh", lang: "Gjuha", none: "Asgjë nuk u gjet" },
};

export const MOTION = {
  de: { off: "Animationen ausschalten", on: "Animationen einschalten" },
  en: { off: "Turn animations off", on: "Turn animations on" },
  sq: { off: "Çaktivizo animacionet", on: "Aktivizo animacionet" },
};
