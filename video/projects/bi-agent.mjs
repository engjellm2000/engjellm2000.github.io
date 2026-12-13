// BI Agent: a commerce investigation on the built-in synthetic dataset: the
// run, the key figures, a finding with its evidence, the caveat, the
// step-by-step trace and the fixture scoreboard.
//
// Needs the app on 127.0.0.1:8000 with its synthetic DuckDB dataset
// (C:\dev\data-analyst-agent: python -m app.seed, then uvicorn app.main:app).
const APP = "http://127.0.0.1:8000";
const REPO = "github.com/engjellm2000/data-analyst-agent";
const STACK = ["Python", "FastAPI", "DuckDB", "PostgreSQL", "Supabase", "Docker"];

export const posterAt = { key: "finding", after: 2.5 };

export async function scenes(s) {
  s.caption("intro");
  await s.card({ kicker: "03 · 2026", title: "BI Agent", accent: "Agent", stack: STACK, footer: REPO }, 4800);

  // The page runs a first investigation by itself; start once it has.
  await s.go(`${APP}/`, { waitFor: ".finding h3", settle: 600 });
  s.caption("run");
  await s.wait(1300);
  await s.click("#run-button", { after: 250 });
  await s.ready("#run-button:not(:disabled)", 60_000);
  await s.wait(2100);

  s.caption("metrics");
  await s.spotlight(".metrics", { ms: 2400, pad: 6 });
  await s.scrollTo("#alerts-title", 1000);
  await s.wait(1600);

  s.caption("drivers");
  await s.scrollTo("#drivers-title", 1000);
  await s.wait(4000);

  s.caption("finding");
  await s.scrollTo("#findings-title", 1100);
  await s.wait(250);
  await s.spotlight(".finding", { ms: 2600, pad: 8 });
  await s.moveTo(".finding .recommendation", 800);
  await s.wait(900);

  s.caption("caveat");
  // The note sits under the findings, near the bottom edge; bring it up first.
  await s.scrollBy(220, 700);
  await s.spotlight(".causality-note", { ms: 4600, pad: 8 });

  s.caption("trace");
  await s.scrollTo("#trace-title", 1100);
  await s.wait(900);
  await s.scrollBy(300, 1600);
  await s.wait(1900);

  s.caption("evals");
  await s.cut(() => s.ready("#eval-scoreboard strong", 90_000));
  // The trace scene already reaches the bottom of the page, so this scroll is usually a no-op.
  await s.scrollTo("#eval-title", 1000);
  await s.wait(500);
  await s.spotlight("#eval-scoreboard", { ms: 4300, pad: 10 });

  s.caption("end");
  await s.card({ title: "BI Agent", accent: "Agent", repo: REPO, footer: "engjellm2000.github.io" }, 4000);
  s.caption(null);
}
