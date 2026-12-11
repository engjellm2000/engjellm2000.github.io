/*
 * Translations.
 * German (de) is the source text written in index.html and is read from the page on load.
 * English (en) and Albanian (sq) below use the same keys as the data-i18n attributes.
 * Keys that never appear in the page (e.g. nav.close) are listed in EXTRA for every language.
 */
(function () {
  "use strict";

  const LANGS = ["de", "en", "sq"];
  const STORAGE_KEY = "em-portfolio-lang";

  const CV = {
    de: "cv/pdf/Engjell-Mustafa-Lebenslauf-DE.pdf",
    en: "cv/pdf/Engjell-Mustafa-CV-EN.pdf",
    sq: "cv/pdf/Engjell-Mustafa-CV-SQ.pdf",
  };

  const EXTRA = {
    de: { "nav.close": "Menü schließen" },
    en: { "nav.close": "Close menu" },
    sq: { "nav.close": "Mbyll menunë" },
  };

  const STRINGS = {
    /* =============================== ENGLISH =============================== */
    en: {
      "meta.title": "Engjëll Mustafa — Software Developer (Backend & Full-Stack)",
      "meta.description": "Engjëll Mustafa, software developer for backend and full-stack. Go, Python and TypeScript: event-driven microservices, checkout and payment flows, data analysis.",

      "nav.skip": "Skip to content",
      "nav.home": "Back to top",
      "nav.main": "Main navigation",
      "nav.work": "Work",
      "nav.skills": "Skills",
      "nav.about": "About",
      "nav.contact": "Contact",
      "nav.language": "Language",
      "nav.cv": "CV",
      "nav.menu": "Open menu",

      "hero.status": "Open to junior roles · Backend &amp; Full-Stack",
      "hero.title": "I build reliable systems for e-commerce.",
      "hero.lead": "Software developer focused on backend and full-stack. With Go, Python and TypeScript I build event-driven microservices, transactional checkout and payment flows, and data analysis — complete, tested and publicly documented.",
      "hero.cta.work": "View my work",
      "hero.cta.cv": "Download CV (PDF)",

      "glance.title": "At a glance",
      "glance.projects": "Public projects on GitHub",
      "glance.services": "Go microservices in ShopClass",
      "glance.grade": "B.Sc. Computer Science, grade (of 10)",
      "glance.grade.value": "8.45",
      "glance.langs": "Working languages",
      "glance.stack": "Core stack",

      "work.kicker": "Selected work",
      "work.title": "Systems I designed and built.",
      "work.lead": "Four projects, from a distributed marketplace to data analysis. Source code, architecture and technical decisions are public on GitHub for each of them.",

      "p.own": "Personal project",
      "p.thesis": "Bachelor thesis",
      "p.source": "Source code on GitHub",
      "p.diagram": "Architecture, simplified",
      "p.challenge": "Challenge",
      "p.solution": "Solution",
      "p.highlights": "Highlights",

      "p1.tagline": "Event-driven marketplace platform built from 20 Go microservices.",
      "p1.challenge": "A marketplace with many sellers: catalog, inventory, payments and orders must scale and fail independently — without an order ever being lost or processed twice.",
      "p1.solution": "20 Go services, each with its own PostgreSQL database, connected through Kafka with a transactional outbox and inbox. Checkout runs as a saga across services instead of a distributed transaction.",
      "p1.highlights": "<li>Payment is requested only after fraud approval and stock reservation; if the check is unavailable, the system fails closed</li><li>Idempotent orders and payment webhooks, including cash on delivery and card payments</li><li>Explainable fraud rules with a review queue for administrators</li><li>Sign-in with Argon2id plus Google, Apple and Facebook; seller approval and moderation</li>",

      "p2.tagline": "German multi-category marketplace built as a modular monolith in Go.",
      "p2.challenge": "A shop combines search, accounts, cart, checkout and order fulfilment. These flows need to stay consistent and modular — without the complexity of premature microservices.",
      "p2.solution": "A modular monolith with ports-and-adapters boundaries and one PostgreSQL database that keeps checkout, stock and invoices transactionally consistent. Events are forwarded to Kafka through an outbox.",
      "p2.highlights": "<li>Transactional checkout with stock locks against overselling and idempotency keys</li><li>Stripe Checkout with webhooks and reconciliation of open payments</li><li>AI shopping assistant using Gemini function calling on the live catalog, with automatic fallback</li><li>Parameterised SQL instead of an ORM, CSRF protection, Argon2id, monitoring with Prometheus and Grafana</li>",

      "p3.tagline": "Evidence-led e-commerce analytics with traceable findings.",
      "p3.challenge": "Analysis should not just produce a conclusion — it has to stay verifiable. At the same time, automated data access must be strictly limited.",
      "p3.solution": "Statistical anomaly detection (MAD) on DuckDB, followed by a bounded investigation using read-only SQL. Every finding is linked to its data source, assumptions and limits.",
      "p3.highlights": "<li>Deterministic, reproducible detection instead of black-box results</li><li>Budgets for steps, queries, time and cost; every query is logged</li><li>Tenant isolation with Supabase Auth and PostgreSQL row-level security</li><li>Import of the public Olist dataset, Shopify OAuth integration, evaluation suite and CI</li>",

      "ba.kicker": "Business analysis · Case study",
      "ba.title": "Returns process in online retail",
      "ba.text": "As-is and to-be process in BPMN 2.0, data analysis with SQL, root-cause analysis, requirements and user stories. Model result: refunds after 5.9 instead of 15.2 days.",
      "ba.cta": "View case study (in German)",
      "lab.hint": "Try it: place an order in the live system and follow every event through ten services.",
      "lab.title": "event flow, simplified",
      "lab.aria": "Simplified ShopClass architecture: ten services exchanging events through Kafka",
      "lab.controls": "Choose a scenario",
      "lab.order": "Place an order",
      "lab.duplicate": "Send webhook twice",
      "lab.fraud": "Fraud suspicion",
      "lab.log": "Event log",
      "metrics.aria": "Key figures",
      "metrics.repos": "public projects on GitHub",
      "metrics.services": "Go microservices in ShopClass",
      "metrics.code": "source code in the repositories",
      "metrics.grade": "B.Sc. Computer Science (grade of 10)",
      "metrics.langbar": "Share of programming languages",
      "metrics.static": "Languages across all repositories · as of December 2026",
      "cmd.open": "Open command palette",
      "cmd.title": "Command palette",
      "cmd.placeholder": "Where to? Projects, CV, contact …",
      "cmd.foot": "↑ ↓ select · Enter open · Esc close",
      "tabs.aria": "Choose view",
      "tabs.arch": "Architecture &amp; results",
      "tabs.code": "View code",
      "code.lines": "Lines",
      "code.open": "Open file on GitHub",
      "code.p1": "A payment webhook can arrive more than once. This function reserves every idempotency key atomically in PostgreSQL: new requests run, retries get the stored response, and the same key with a different body is detected as a conflict.",
      "code.p2": "Checkout is an application service with ports: validate input, create the order idempotently, create the payment session. If that fails, the saga is marked as retryable instead of the order silently getting lost.",
      "code.p3": "Before an analysis query reaches the database, this guard checks it: exactly one read-only SELECT or WITH query, no comments, no write statements.",
      "code.p4": "The order service publishes events through a RabbitMQ direct exchange. If the channel is missing, the connection is rebuilt; every step is logged centrally in Elasticsearch.",
      "p4.title": "Services marketplace",
      "p4.tagline": "Microservice platform with Node.js, RabbitMQ and Kubernetes on AWS.",
      "p4.challenge": "A platform for buying and selling services with offers, orders, reviews and real-time chat — independently deployable and observable in operation.",
      "p4.solution": "Eight Node.js/TypeScript services behind an API gateway, connected asynchronously through RabbitMQ. Each service has its own Jenkins pipeline and runs on Kubernetes.",
      "p4.highlights": "<li>Deployment on Kubernetes, locally with Minikube and in the cloud on AWS</li><li>Real-time chat with Socket.IO and the Redis adapter</li><li>Monitoring with Elasticsearch, Metricbeat, Heartbeat and Elastic APM</li><li>Shared TypeScript library published as an npm package for all services</li>",

      "skills.kicker": "Skills",
      "skills.title": "What I bring to a team.",
      "skills.lead": "Every skill listed here is implemented in at least one of the projects above and can be checked in the source code.",
      "s1.title": "Backend development",
      "s1.text": "APIs and services with clear module boundaries, parameterised SQL and automated tests.",
      "s2.title": "Distributed systems",
      "s2.text": "Event-driven architecture with outbox/inbox, sagas and idempotent processing.",
      "s3.title": "Databases &amp; data",
      "s3.text": "Data modelling and transactions in PostgreSQL, caching with Redis, analytics with DuckDB.",
      "s4.title": "Frontend",
      "s4.text": "Responsive interfaces with React and Next.js, connected to typed APIs.",
      "s5.title": "Cloud &amp; DevOps",
      "s5.text": "Containers, Kubernetes deployments, CI/CD pipelines and monitoring in operation.",
      "s6.title": "Security",
      "s6.text": "Secure sign-in, CSRF protection, tenant isolation, rate limiting and verified webhooks.",

      "about.kicker": "About",
      "about.title": "Software that reliably models real business processes.",
      "about.p1": "I am a software developer with a bachelor's degree in Computer Science. I am interested in how software reliably handles what happens behind an online shop: orders, payments, inventory and invoices. That is why I build complete systems rather than isolated exercises — with architecture decisions, tests, CI/CD and monitoring.",
      "about.p2": "I work in a structured, independent way, including remotely, and communicate fluently in German, English and Albanian. I am looking for a team where I can take ownership of features and learn from experienced engineers.",
      "about.edu": "Education",
      "about.edu.title": "B.Sc. Computer Science",
      "about.edu.school": "University of Prizren “Ukshin Hoti”, Kosovo",
      "about.edu.meta": "2021 – 2025 · Grade 8.45 / 10",
      "about.edu.thesis": "Thesis: e-commerce web application with Node.js microservices, RabbitMQ, Jenkins CI/CD and Kubernetes.",
      "about.langs": "Languages",
      "about.lang.sq": "Albanian",
      "about.lang.native": "Native",
      "about.lang.de": "German",
      "about.lang.de.level": "Fluent · Goethe B2",
      "about.lang.en": "English",
      "about.lang.fluent": "Fluent",

      "pr1.title": "Clear boundaries",
      "pr1.text": "Modules and services own their data and contracts — dependencies stay visible.",
      "pr2.title": "Fail safely",
      "pr2.text": "Idempotency, retries and fail-closed behaviour instead of silent errors or double charges.",
      "pr3.title": "Evidence over claims",
      "pr3.text": "Tests, metrics and documented limits — what has not been verified is not promised.",
      "pr4.title": "Document decisions",
      "pr4.text": "READMEs and architecture notes so the whole team understands why something was built this way.",

      "contact.kicker": "Contact",
      "contact.title": "Let’s talk.",
      "contact.lead": "I welcome enquiries about junior backend or full-stack roles. Email is the fastest way to reach me.",
      "contact.cv": "Download CV",
      "contact.profiles": "Profiles",

      "footer.location": "Dragash, Kosovo",
      "footer.built": "Built without a framework using HTML, CSS and JavaScript.",
      "footer.source": "Source code",
    },

    /* =============================== SHQIP =============================== */
    sq: {
      "meta.title": "Engjëll Mustafa — Zhvillues Softueri (Backend & Full-Stack)",
      "meta.description": "Engjëll Mustafa, zhvillues softueri për backend dhe full-stack. Go, Python dhe TypeScript: mikroshërbime të drejtuara nga ngjarjet, procese checkout-i dhe pagesash, analizë të dhënash.",

      "nav.skip": "Kalo te përmbajtja",
      "nav.home": "Kthehu në fillim",
      "nav.main": "Navigimi kryesor",
      "nav.work": "Projektet",
      "nav.skills": "Aftësitë",
      "nav.about": "Rreth meje",
      "nav.contact": "Kontakti",
      "nav.language": "Gjuha",
      "nav.cv": "CV",
      "nav.menu": "Hap menunë",

      "hero.status": "I hapur për pozita junior · Backend &amp; Full-Stack",
      "hero.title": "Ndërtoj sisteme të besueshme për e-commerce.",
      "hero.lead": "Zhvillues softueri me fokus në backend dhe full-stack. Me Go, Python dhe TypeScript ndërtoj mikroshërbime të drejtuara nga ngjarjet, procese transaksionale checkout-i dhe pagesash, si dhe analiza të dhënash — të plota, të testuara dhe të dokumentuara publikisht.",
      "hero.cta.work": "Shiko projektet",
      "hero.cta.cv": "Shkarko CV-në (PDF)",

      "glance.title": "Me një shikim",
      "glance.projects": "Projekte publike në GitHub",
      "glance.services": "Mikroshërbime Go në ShopClass",
      "glance.grade": "B.Sc. Shkenca Kompjuterike, nota (nga 10)",
      "glance.grade.value": "8,45",
      "glance.langs": "Gjuhët e punës",
      "glance.stack": "Teknologjitë kryesore",

      "work.kicker": "Projekte të përzgjedhura",
      "work.title": "Sisteme që i kam projektuar dhe ndërtuar.",
      "work.lead": "Katër projekte, nga një treg online i shpërndarë deri te analiza e të dhënave. Kodi burimor, arkitektura dhe vendimet teknike janë publike në GitHub për secilin prej tyre.",

      "p.own": "Projekt personal",
      "p.thesis": "Punimi i diplomës",
      "p.source": "Kodi burimor në GitHub",
      "p.diagram": "Arkitektura, e thjeshtuar",
      "p.challenge": "Sfida",
      "p.solution": "Zgjidhja",
      "p.highlights": "Pikat kryesore",

      "p1.tagline": "Platformë tregu e drejtuar nga ngjarjet, e ndërtuar nga 20 mikroshërbime Go.",
      "p1.challenge": "Një treg me shumë shitës: katalogu, inventari, pagesat dhe porositë duhet të shkallëzohen dhe të dështojnë në mënyrë të pavarur — pa humbur asnjë porosi dhe pa e përpunuar dy herë.",
      "p1.solution": "20 shërbime Go, secili me bazën e vet PostgreSQL, të lidhura përmes Kafka me transactional outbox dhe inbox. Checkout-i funksionon si saga mes shërbimeve, në vend të një transaksioni të shpërndarë.",
      "p1.highlights": "<li>Pagesa kërkohet vetëm pas miratimit kundër mashtrimit dhe rezervimit të stokut; nëse kontrolli nuk funksionon, sistemi mbyllet në mënyrë të sigurt</li><li>Porosi dhe webhook pagesash idempotente, përfshirë pagesën në dorëzim dhe me kartë</li><li>Rregulla të shpjegueshme kundër mashtrimit me radhë rishikimi për administratorët</li><li>Hyrje me Argon2id si dhe me Google, Apple e Facebook; miratim dhe moderim i shitësve</li>",

      "p2.tagline": "Treg online gjerman me shumë kategori, i ndërtuar si monolit modular në Go.",
      "p2.challenge": "Një dyqan bashkon kërkimin, llogaritë, shportën, checkout-in dhe përmbushjen e porosive. Këto procese duhet të mbeten të qëndrueshme dhe modulare — pa kompleksitetin e mikroshërbimeve të parakohshme.",
      "p2.solution": "Monolit modular me kufij ports-and-adapters dhe një bazë PostgreSQL që mban checkout-in, stokun dhe faturat në përputhje transaksionale. Ngjarjet dërgohen në Kafka përmes outbox.",
      "p2.highlights": "<li>Checkout transaksional me bllokim stoku kundër mbishitjes dhe çelësa idempotence</li><li>Stripe Checkout me webhook dhe rakordim të pagesave të hapura</li><li>Asistent blerjesh me AI përmes function calling të Gemini mbi katalogun aktual, me rezervë automatike</li><li>SQL i parametrizuar në vend të ORM, mbrojtje CSRF, Argon2id, monitorim me Prometheus dhe Grafana</li>",

      "p3.tagline": "Analizë e-commerce e bazuar në prova, me gjetje të gjurmueshme.",
      "p3.challenge": "Analiza nuk duhet të japë vetëm një përfundim — ajo duhet të mbetet e verifikueshme. Njëkohësisht, qasja e automatizuar në të dhëna duhet të jetë rreptësisht e kufizuar.",
      "p3.solution": "Zbulim statistikor i anomalive (MAD) mbi DuckDB, i ndjekur nga një hetim i kufizuar me SQL vetëm për lexim. Çdo gjetje lidhet me burimin e të dhënave, supozimet dhe kufizimet.",
      "p3.highlights": "<li>Zbulim determinist dhe i riprodhueshëm, në vend të rezultateve “black box”</li><li>Kufij për hapa, pyetje, kohë dhe kosto; çdo pyetje regjistrohet</li><li>Ndarje e klientëve me Supabase Auth dhe PostgreSQL row-level security</li><li>Import i dataset-it publik Olist, integrim Shopify OAuth, suitë vlerësimi dhe CI</li>",

      "ba.kicker": "Analizë biznesi · Studim rasti",
      "ba.title": "Procesi i kthimeve në tregtinë online",
      "ba.text": "Procesi aktual dhe i synuar në BPMN 2.0, analizë të dhënash me SQL, analizë e shkaqeve, kërkesa dhe user stories. Rezultati i modelit: rimbursim pas 5,9 ditësh në vend të 15,2.",
      "ba.cta": "Shiko studimin e rastit (në gjermanisht)",
      "lab.hint": "Provojeni: nisni një porosi në sistemin live dhe ndiqni çdo ngjarje nëpër dhjetë shërbime.",
      "lab.title": "rrjedha e ngjarjeve, e thjeshtuar",
      "lab.aria": "Arkitektura e thjeshtuar e ShopClass: dhjetë shërbime që shkëmbejnë ngjarje përmes Kafka",
      "lab.controls": "Zgjidhni një skenar",
      "lab.order": "Nis një porosi",
      "lab.duplicate": "Dërgo webhook dy herë",
      "lab.fraud": "Dyshim për mashtrim",
      "lab.log": "Regjistri i ngjarjeve",
      "metrics.aria": "Shifrat kryesore",
      "metrics.repos": "projekte publike në GitHub",
      "metrics.services": "mikroshërbime Go në ShopClass",
      "metrics.code": "kod burimor në repository",
      "metrics.grade": "B.Sc. Shkenca Kompjuterike (nota nga 10)",
      "metrics.langbar": "Pjesa e gjuhëve të programimit",
      "metrics.static": "Gjuhët në të gjitha repository-t · gjendja dhjetor 2026",
      "cmd.open": "Hap paletën e komandave",
      "cmd.title": "Paleta e komandave",
      "cmd.placeholder": "Ku dëshironi të shkoni? Projektet, CV, kontakti …",
      "cmd.foot": "↑ ↓ zgjidh · Enter hap · Esc mbyll",
      "tabs.aria": "Zgjidh pamjen",
      "tabs.arch": "Arkitektura &amp; rezultatet",
      "tabs.code": "Shiko kodin",
      "code.lines": "Rreshtat",
      "code.open": "Hap skedarin në GitHub",
      "code.p1": "Një webhook pagese mund të vijë më shumë se një herë. Ky funksion rezervon çdo çelës idempotence në mënyrë atomike në PostgreSQL: kërkesat e reja ekzekutohen, përsëritjet marrin përgjigjen e ruajtur, dhe i njëjti çelës me përmbajtje tjetër njihet si konflikt.",
      "code.p2": "Checkout-i është shërbim aplikacioni me porta: kontrollon hyrjen, krijon porosinë në mënyrë idempotente dhe krijon sesionin e pagesës. Nëse kjo dështon, saga shënohet si e përsëritshme, në vend që porosia të humbasë pa u vënë re.",
      "code.p3": "Para se një pyetje analize të arrijë në bazën e të dhënave, ky kontrollues verifikon: saktësisht një pyetje SELECT ose WITH vetëm për lexim, pa komente, pa komanda shkrimi.",
      "code.p4": "Shërbimi i porosive publikon ngjarje përmes një direct exchange në RabbitMQ. Nëse kanali mungon, lidhja rindërtohet; çdo hap regjistrohet në mënyrë qendrore në Elasticsearch.",
      "p4.title": "Treg shërbimesh",
      "p4.tagline": "Platformë mikroshërbimesh me Node.js, RabbitMQ dhe Kubernetes në AWS.",
      "p4.challenge": "Një platformë për blerjen dhe shitjen e shërbimeve me oferta, porosi, vlerësime dhe chat në kohë reale — e vendosshme në mënyrë të pavarur dhe e monitorueshme gjatë operimit.",
      "p4.solution": "Tetë shërbime Node.js/TypeScript pas një API gateway, të lidhura në mënyrë asinkrone përmes RabbitMQ. Çdo shërbim ka pipeline-in e vet Jenkins dhe ekzekutohet në Kubernetes.",
      "p4.highlights": "<li>Vendosje në Kubernetes, lokalisht me Minikube dhe në cloud në AWS</li><li>Chat në kohë reale me Socket.IO dhe Redis adapter</li><li>Monitorim me Elasticsearch, Metricbeat, Heartbeat dhe Elastic APM</li><li>Librari e përbashkët TypeScript e publikuar si paketë npm për të gjitha shërbimet</li>",

      "skills.kicker": "Aftësitë",
      "skills.title": "Çfarë sjell në një ekip.",
      "skills.lead": "Çdo aftësi e listuar këtu është zbatuar në të paktën një nga projektet më sipër dhe mund të verifikohet në kodin burimor.",
      "s1.title": "Zhvillim backend",
      "s1.text": "API dhe shërbime me kufij të qartë modulesh, SQL të parametrizuar dhe teste të automatizuara.",
      "s2.title": "Sisteme të shpërndara",
      "s2.text": "Arkitekturë e drejtuar nga ngjarjet me outbox/inbox, saga dhe përpunim idempotent.",
      "s3.title": "Baza të dhënash &amp; të dhëna",
      "s3.text": "Modelim të dhënash dhe transaksione në PostgreSQL, caching me Redis, analiza me DuckDB.",
      "s4.title": "Frontend",
      "s4.text": "Ndërfaqe responsive me React dhe Next.js, të lidhura me API të tipizuara.",
      "s5.title": "Cloud &amp; DevOps",
      "s5.text": "Kontejnerë, vendosje në Kubernetes, pipeline CI/CD dhe monitorim gjatë operimit.",
      "s6.title": "Siguria",
      "s6.text": "Hyrje e sigurt, mbrojtje CSRF, ndarje e klientëve, rate limiting dhe webhook të verifikuara.",

      "about.kicker": "Rreth meje",
      "about.title": "Softuer që modelon me besueshmëri proceset reale të biznesit.",
      "about.p1": "Jam zhvillues softueri me diplomë bachelor në Shkenca Kompjuterike. Më intereson si softueri trajton me besueshmëri atë që ndodh pas një dyqani online: porositë, pagesat, inventarin dhe faturat. Prandaj ndërtoj sisteme të plota në vend të ushtrimeve të izoluara — me vendime arkitekturore, teste, CI/CD dhe monitorim.",
      "about.p2": "Punoj në mënyrë të strukturuar dhe të pavarur, edhe në distancë, dhe komunikoj rrjedhshëm në gjermanisht, anglisht dhe shqip. Kërkoj një ekip ku mund të marr përgjegjësi për funksionalitete dhe të mësoj nga inxhinierë me përvojë.",
      "about.edu": "Arsimimi",
      "about.edu.title": "B.Sc. Shkenca Kompjuterike",
      "about.edu.school": "Universiteti i Prizrenit „Ukshin Hoti“, Kosovë",
      "about.edu.meta": "2021 – 2025 · Nota 8,45 / 10",
      "about.edu.thesis": "Punimi i diplomës: aplikacion web e-commerce me mikroshërbime Node.js, RabbitMQ, Jenkins CI/CD dhe Kubernetes.",
      "about.langs": "Gjuhët",
      "about.lang.sq": "Shqip",
      "about.lang.native": "Gjuhë amtare",
      "about.lang.de": "Gjermanisht",
      "about.lang.de.level": "Rrjedhshëm · Goethe B2",
      "about.lang.en": "Anglisht",
      "about.lang.fluent": "Rrjedhshëm",

      "pr1.title": "Kufij të qartë",
      "pr1.text": "Modulet dhe shërbimet zotërojnë të dhënat dhe kontratat e tyre — varësitë mbeten të dukshme.",
      "pr2.title": "Dështim i sigurt",
      "pr2.text": "Idempotencë, riprovime dhe fail-closed në vend të gabimeve të heshtura ose pagesave të dyfishta.",
      "pr3.title": "Prova, jo pretendime",
      "pr3.text": "Teste, metrika dhe kufizime të dokumentuara — ajo që nuk është verifikuar nuk premtohet.",
      "pr4.title": "Vendime të dokumentuara",
      "pr4.text": "README dhe shënime arkitekturore, që i gjithë ekipi ta kuptojë pse diçka është ndërtuar kështu.",

      "contact.kicker": "Kontakti",
      "contact.title": "Le të flasim.",
      "contact.lead": "Mirëpres ofertat tuaja për pozita junior në backend ose full-stack. Mënyra më e shpejtë për të më kontaktuar është me email.",
      "contact.cv": "Shkarko CV-në",
      "contact.profiles": "Profilet",

      "footer.location": "Dragash, Kosovë",
      "footer.built": "Ndërtuar pa framework, me HTML, CSS dhe JavaScript.",
      "footer.source": "Kodi burimor",
    },
  };

  /* German source: read from the page so the HTML stays the single source of truth. */
  const de = {};
  document.querySelectorAll("[data-i18n]").forEach((el) => { de[el.dataset.i18n] = el.innerHTML; });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { de[el.dataset.i18nAria] = el.getAttribute("aria-label"); });
  document.querySelectorAll("[data-i18n-content]").forEach((el) => { de[el.dataset.i18nContent] = el.getAttribute("content"); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { de[el.dataset.i18nPlaceholder] = el.getAttribute("placeholder"); });
  STRINGS.de = de;
  LANGS.forEach((l) => Object.assign(STRINGS[l], EXTRA[l]));

  const listeners = [];

  function detect() {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* storage unavailable */ }
    const browser = (navigator.language || "de").slice(0, 2).toLowerCase();
    return LANGS.includes(browser) ? browser : "de";
  }

  function apply(lang, { updateUrl = true } = {}) {
    const dict = STRINGS[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = dict[el.dataset.i18n];
      if (v !== undefined) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const v = dict[el.dataset.i18nAria];
      if (v !== undefined) el.setAttribute("aria-label", v);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const v = dict[el.dataset.i18nPlaceholder];
      if (v !== undefined) el.setAttribute("placeholder", v);
    });
    document.querySelectorAll("[data-i18n-content]").forEach((el) => {
      const v = dict[el.dataset.i18nContent];
      if (v !== undefined) el.setAttribute("content", v);
    });
    document.querySelectorAll("[data-cv]").forEach((a) => { a.href = CV[lang]; });
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));

    api.lang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
    }
    listeners.forEach((fn) => fn(lang));
  }

  const api = {
    lang: "de",
    t: (key) => (STRINGS[api.lang] && STRINGS[api.lang][key]) || STRINGS.de[key] || key,
    set: apply,
    onChange: (fn) => listeners.push(fn),
  };
  window.i18n = api;

  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => apply(b.dataset.lang)));

  const initial = detect();
  if (initial === "de") {
    document.querySelectorAll("[data-cv]").forEach((a) => { a.href = CV.de; });
  } else {
    apply(initial, { updateUrl: false });
  }
})();
