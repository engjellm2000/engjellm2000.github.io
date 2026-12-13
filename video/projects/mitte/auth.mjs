// Signs the recording browser in to MITTE's OMS with the local staff account
// from the project's git-ignored .env.local-staging (STAFF_CREDENTIALS). The
// password goes straight into the page's own sign-in request and is never logged.
import { readFileSync } from "node:fs";

export const SHOP = "http://localhost:18080";
const ENV_FILE = process.env.MITTE_ENV_FILE ?? "C:/dev/mitte-marketplace/.env.local-staging";

function staffAccount() {
  const line = readFileSync(ENV_FILE, "utf8").split(/\r?\n/).find((l) => l.startsWith("STAFF_CREDENTIALS="));
  const pair = (line ?? "").slice("STAFF_CREDENTIALS=".length).trim().replace(/^["']|["']$/g, "").split(",")[0];
  const at = pair.indexOf(":");
  if (at < 1) throw new Error(`no STAFF_CREDENTIALS account in ${ENV_FILE}`);
  return { username: pair.slice(0, at), password: pair.slice(at + 1) };
}

export async function signInStaff(cdp) {
  await cdp.go(`${SHOP}/oms`);
  const body = JSON.stringify(JSON.stringify(staffAccount()));
  const status = await cdp.evaluate(`fetch("/api/staff/login", { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": document.querySelector('meta[name="csrf-token"]')?.content ?? "" }, body: ${body} }).then((r) => r.status)`);
  if (status !== 200) throw new Error(`staff sign-in failed: HTTP ${status}`);
}
