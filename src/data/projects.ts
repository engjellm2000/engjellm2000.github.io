import type { Key } from "../i18n/strings";
import type { Repo } from "../lib/github";

export type Project = {
  id: string;
  num: string;
  kind: "p.own" | "p.thesis";
  year: string;
  title: string | Key;
  tagline: Key;
  chips: string[];
  repo: Repo;
  diagram: "ShopClass" | "Mitte" | "BiAgent" | "Thesis";
  challenge: Key;
  solution: Key;
  highlights: Key;
  excerpt: number;
  note: Key;
};

export const PROJECTS: Project[] = [
  {
    id: "shopclass", num: "01", kind: "p.own", year: "2026", title: "ShopClass", tagline: "p1.tagline",
    chips: ["Go", "Kafka", "PostgreSQL", "Redis", "Next.js", "Docker", "Kubernetes", "Helm", "Prometheus"],
    repo: "pantreg-go-kafka-event-driven-microservices-platform", diagram: "ShopClass",
    challenge: "p1.challenge", solution: "p1.solution", highlights: "p1.highlights", excerpt: 0, note: "code.p1",
  },
  {
    id: "mitte", num: "02", kind: "p.own", year: "2026", title: "MITTE", tagline: "p2.tagline",
    chips: ["Go", "PostgreSQL", "React", "Vite", "Stripe", "Kafka", "Gemini API", "Grafana"],
    repo: "mitte-marketplace", diagram: "Mitte",
    challenge: "p2.challenge", solution: "p2.solution", highlights: "p2.highlights", excerpt: 1, note: "code.p2",
  },
  {
    id: "bi-agent", num: "03", kind: "p.own", year: "2026", title: "BI Agent", tagline: "p3.tagline",
    chips: ["Python", "FastAPI", "DuckDB", "PostgreSQL", "Supabase", "Docker", "pytest"],
    repo: "data-analyst-agent", diagram: "BiAgent",
    challenge: "p3.challenge", solution: "p3.solution", highlights: "p3.highlights", excerpt: 2, note: "code.p3",
  },
  {
    id: "thesis", num: "04", kind: "p.thesis", year: "2025", title: "p4.title", tagline: "p4.tagline",
    chips: ["TypeScript", "Node.js", "React", "RabbitMQ", "Elasticsearch", "Redis", "Kubernetes", "AWS", "Jenkins"],
    repo: "ecommerce-app", diagram: "Thesis",
    challenge: "p4.challenge", solution: "p4.solution", highlights: "p4.highlights", excerpt: 3, note: "code.p4",
  },
];

export const SKILLS = [
  { icon: "server", title: "s1.title", text: "s1.text", chips: ["Go", "Python", "TypeScript", "Node.js", "FastAPI", "REST", "gRPC"] },
  { icon: "network", title: "s2.title", text: "s2.text", chips: ["Kafka", "RabbitMQ", "Microservices", "Sagas", "Idempotenz"] },
  { icon: "database", title: "s3.title", text: "s3.text", chips: ["PostgreSQL", "SQL", "Redis", "DuckDB", "Elasticsearch"] },
  { icon: "layout", title: "s4.title", text: "s4.text", chips: ["React", "Next.js", "Vite", "Redux", "HTML/CSS"] },
  { icon: "cloud", title: "s5.title", text: "s5.text", chips: ["Docker", "Kubernetes", "Helm", "AWS", "Jenkins", "GitHub Actions", "Prometheus", "Grafana"] },
  { icon: "shield", title: "s6.title", text: "s6.text", chips: ["Argon2id", "OAuth 2.0", "JWT", "Row-Level Security", "CSRF"] },
] as const;
