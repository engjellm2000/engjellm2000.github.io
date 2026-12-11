// Architecture diagrams, converted from the hand-written SVGs of v4. Styled by the .d-* classes.
import type { JSX } from "react";

export function ShopClassDiagram({ id }: { id: string }): JSX.Element {
  return (
    <svg viewBox="0 0 640 300" role="img" aria-labelledby={`${id}-title`}>
    <title id={`${id}-title`}>ShopClass architecture: web client and payment provider connect through an API gateway to 20 Go services, which communicate via Apache Kafka.</title>
    <g className="d-node"><rect x="20" y="20" width="150" height="54" rx="8"/><text x="95" y="43">Web · Next.js</text><text className="d-sub" x="95" y="60">storefront</text></g>
    <g className="d-node d-accent"><rect x="245" y="20" width="150" height="54" rx="8"/><text x="320" y="43">API Gateway</text><text className="d-sub" x="320" y="60">sessions · rate limit</text></g>
    <g className="d-node"><rect x="470" y="20" width="150" height="54" rx="8"/><text x="545" y="43">Payment provider</text><text className="d-sub" x="545" y="60">card · cash on delivery</text></g>
    <path className="d-edge" d="M170 47h71" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M170 47h71"/>
    <path className="d-edge" d="M470 47h-71" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M470 47h-71"/>
    <path className="d-edge" d="M320 74v26" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M320 74v26"/>
    
    <g className="d-small">
    <rect x="20" y="104" width="112" height="32" rx="6"/><text x="76" y="124">identity</text>
    <rect x="142" y="104" width="112" height="32" rx="6"/><text x="198" y="124">catalog</text>
    <rect x="264" y="104" width="112" height="32" rx="6"/><text x="320" y="124">cart · pricing</text>
    <rect x="386" y="104" width="112" height="32" rx="6"/><text x="442" y="124">checkout</text>
    <rect x="508" y="104" width="112" height="32" rx="6"/><text x="564" y="124">orders</text>
    <rect x="20" y="144" width="112" height="32" rx="6"/><text x="76" y="164">payments</text>
    <rect x="142" y="144" width="112" height="32" rx="6"/><text x="198" y="164">inventory</text>
    <rect x="264" y="144" width="112" height="32" rx="6"/><text x="320" y="164">fraud</text>
    <rect x="386" y="144" width="112" height="32" rx="6"/><text x="442" y="164">fulfilment</text>
    <rect x="508" y="144" width="112" height="32" rx="6"/><text x="564" y="164">+ 10 more</text>
    </g>
    <g className="d-dash"><path d="M76 176v32M198 176v32M320 176v32M442 176v32M564 176v32"/></g>
    <g className="d-bus"><rect x="20" y="208" width="600" height="40" rx="8"/><text x="320" y="233">Apache Kafka — transactional outbox → topics → idempotent inbox</text></g>
    <text className="d-foot" x="320" y="280">PostgreSQL per service · Redis · Docker Compose · Kubernetes + Helm · Prometheus</text>
    </svg>
  );
}

export function MitteDiagram({ id }: { id: string }): JSX.Element {
  return (
    <svg viewBox="0 0 640 300" role="img" aria-labelledby={`${id}-title`}>
    <title id={`${id}-title`}>MITTE architecture: a React storefront talks to a Go modular monolith with catalog, accounts, cart, checkout, OMS and AI assistant modules, backed by PostgreSQL with an outbox relay to Kafka, plus Stripe and Google Gemini integrations.</title>
    <g className="d-node"><rect x="20" y="20" width="160" height="54" rx="8"/><text x="100" y="43">React · Vite</text><text className="d-sub" x="100" y="60">storefront + staff UI</text></g>
    <g className="d-node"><rect x="20" y="123" width="160" height="54" rx="8"/><text x="100" y="146">Stripe</text><text className="d-sub" x="100" y="163">checkout · webhooks</text></g>
    <g className="d-node"><rect x="20" y="210" width="160" height="54" rx="8"/><text x="100" y="233">Google Gemini</text><text className="d-sub" x="100" y="250">function calling</text></g>
    
    <g className="d-group"><rect x="220" y="14" width="400" height="176" rx="10"/><text className="d-label" x="236" y="36">Go · modular monolith (ports &amp; adapters)</text></g>
    <g className="d-small">
    <rect x="236" y="50" width="118" height="34" rx="6"/><text x="295" y="71">catalog · search</text>
    <rect x="361" y="50" width="118" height="34" rx="6"/><text x="420" y="71">accounts</text>
    <rect x="486" y="50" width="118" height="34" rx="6"/><text x="545" y="71">cart · promos</text>
    <rect x="236" y="92" width="118" height="34" rx="6"/><text x="295" y="113">checkout</text>
    <rect x="361" y="92" width="118" height="34" rx="6"/><text x="420" y="113">OMS</text>
    <rect x="486" y="92" width="118" height="34" rx="6"/><text x="545" y="113">AI assistant</text>
    <rect x="236" y="134" width="368" height="40" rx="6" className="d-soft"/><text x="420" y="158">HTTP · gRPC · health checks · Prometheus metrics</text>
    </g>
    <path className="d-edge" d="M180 47h36" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M180 47h36"/>
    <path className="d-edge" d="M180 150h36" markerStart="url(#arrow)" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M180 150h36"/>
    <path className="d-edge" d="M180 237H200Q210 237 210 227V186Q210 176 216 176" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M180 237H200Q210 237 210 227V186Q210 176 216 176"/>
    
    <g className="d-node"><rect x="236" y="216" width="170" height="48" rx="8"/><text x="321" y="237">PostgreSQL</text><text className="d-sub" x="321" y="253">orders · stock · outbox</text></g>
    <g className="d-node d-accent"><rect x="450" y="216" width="170" height="48" rx="8"/><text x="535" y="237">Kafka</text><text className="d-sub" x="535" y="253">order-relay</text></g>
    <path className="d-edge" d="M321 190v22" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M321 190v22"/>
    <path className="d-edge" d="M406 240h40" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M406 240h40"/>
    <text className="d-foot" x="420" y="290">Grafana · GitHub Actions CI/CD · Kubernetes manifests</text>
    </svg>
  );
}

export function BiAgentDiagram({ id }: { id: string }): JSX.Element {
  return (
    <svg viewBox="0 0 640 300" role="img" aria-labelledby={`${id}-title`}>
    <title id={`${id}-title`}>BI Agent pipeline: data sources load into DuckDB, a detector finds anomalies, a bounded investigator runs read-only SQL under guardrails, and a reporter produces evidence-linked reports in the web UI.</title>
    <g className="d-node"><rect x="20" y="24" width="180" height="58" rx="8"/><text x="110" y="48">Data sources</text><text className="d-sub" x="110" y="66">synthetic · Olist · Shopify</text></g>
    <g className="d-node"><rect x="230" y="24" width="180" height="58" rx="8"/><text x="320" y="48">DuckDB</text><text className="d-sub" x="320" y="66">read-only analytics store</text></g>
    <g className="d-node d-accent"><rect x="440" y="24" width="180" height="58" rx="8"/><text x="530" y="48">Detector</text><text className="d-sub" x="530" y="66">robust MAD anomalies</text></g>
    <path className="d-edge" d="M200 53h26" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M200 53h26"/>
    <path className="d-edge" d="M410 53h26" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M410 53h26"/>
    <path className="d-edge" d="M530 82v34" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M530 82v34"/>
    
    <g className="d-node d-accent"><rect x="440" y="120" width="180" height="58" rx="8"/><text x="530" y="144">Investigator</text><text className="d-sub" x="530" y="162">bounded hypothesis tests</text></g>
    <g className="d-node"><rect x="230" y="120" width="180" height="58" rx="8"/><text x="320" y="144">Reporter</text><text className="d-sub" x="320" y="162">evidence · assumptions</text></g>
    <g className="d-node"><rect x="20" y="120" width="180" height="58" rx="8"/><text x="110" y="144">Web UI · API</text><text className="d-sub" x="110" y="162">FastAPI · JSON/CSV export</text></g>
    <path className="d-edge" d="M440 149h-26" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M440 149h-26"/>
    <path className="d-edge" d="M230 149h-26" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M230 149h-26"/>
    
    <g className="d-guard"><rect x="20" y="206" width="600" height="44" rx="8"/><text x="320" y="233">guardrails: SELECT-only · row limits · step, time &amp; cost budgets</text></g>
    <path className="d-dash-line" d="M530 178v28"/>
    <text className="d-foot" x="320" y="284">Supabase Auth + row-level security · pytest · evaluation suite · CI</text>
    </svg>
  );
}

export function ThesisDiagram({ id }: { id: string }): JSX.Element {
  return (
    <svg viewBox="0 0 640 300" role="img" aria-labelledby={`${id}-title`}>
    <title id={`${id}-title`}>Thesis architecture: a React frontend calls an API gateway, which routes to seven Node.js services that communicate through RabbitMQ, deployed on Kubernetes with Jenkins pipelines and Elastic APM monitoring.</title>
    <g className="d-node"><rect x="20" y="20" width="170" height="54" rx="8"/><text x="105" y="43">React · Redux</text><text className="d-sub" x="105" y="60">web frontend</text></g>
    <g className="d-node d-accent"><rect x="235" y="20" width="170" height="54" rx="8"/><text x="320" y="43">API Gateway</text><text className="d-sub" x="320" y="60">Express · Socket.IO · JWT</text></g>
    <g className="d-node"><rect x="450" y="20" width="170" height="54" rx="8"/><text x="535" y="43">Elasticsearch</text><text className="d-sub" x="535" y="60">search · APM · metrics</text></g>
    <path className="d-edge" d="M190 47h41" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M190 47h41"/>
    <path className="d-edge" d="M405 47h41" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M405 47h41"/>
    <path className="d-edge" d="M320 74v28" markerEnd="url(#arrow)"/>
    <path className="d-flow" d="M320 74v28"/>
    
    <g className="d-small">
    <rect x="20" y="106" width="80" height="34" rx="6"/><text x="60" y="127">auth</text>
    <rect x="106" y="106" width="80" height="34" rx="6"/><text x="146" y="127">users</text>
    <rect x="192" y="106" width="80" height="34" rx="6"/><text x="232" y="127">offers</text>
    <rect x="278" y="106" width="84" height="34" rx="6"/><text x="320" y="127">orders</text>
    <rect x="368" y="106" width="80" height="34" rx="6"/><text x="408" y="127">reviews</text>
    <rect x="454" y="106" width="80" height="34" rx="6"/><text x="494" y="127">chat</text>
    <rect x="540" y="106" width="80" height="34" rx="6"/><text x="580" y="127">messaging</text>
    </g>
    <g className="d-dash"><path d="M60 140v30M146 140v30M232 140v30M320 140v30M408 140v30M494 140v30M580 140v30"/></g>
    <g className="d-bus"><rect x="20" y="170" width="600" height="40" rx="8"/><text x="320" y="195">RabbitMQ — asynchronous events between services</text></g>
    <g className="d-group"><rect x="20" y="226" width="600" height="40" rx="8"/><text className="d-label-c" x="320" y="251">Kubernetes (Minikube · AWS) · Jenkins pipeline per service · Docker</text></g>
    <text className="d-foot" x="320" y="290">shared TypeScript library published as an npm package</text>
    </svg>
  );
}
