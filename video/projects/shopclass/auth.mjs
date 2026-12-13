// Signs the recording browser in as a disposable local ADMIN ("Demo Admin",
// a .test address). The password and the TOTP secret are made and kept inside
// the page, so they never reach this process, the terminal or a frame.
import { execFileSync } from "node:child_process";
import { sleep } from "../../lib/cdp.mjs";

export const SHOP = "http://localhost:3000";

const TOTP = `window.__totp = async (secret) => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = ""; for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const bytes = new Uint8Array(Math.floor(bits.length / 8)); for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  let counter = Math.floor(Date.now() / 30000); const message = new Uint8Array(8);
  for (let i = 7; i >= 0; i--) { message[i] = counter & 0xff; counter = Math.floor(counter / 256); }
  const key = await crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const hash = new Uint8Array(await crypto.subtle.sign("HMAC", key, message)); const offset = hash[19] & 15;
  return String((((hash[offset] & 127) << 24) | (hash[offset + 1] << 16) | (hash[offset + 2] << 8) | hash[offset + 3]) % 1e6).padStart(6, "0");
};
window.__post = (path, body) => fetch("/api/auth/" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });`;

export async function signInAdmin(cdp) {
  await cdp.go(`${SHOP}/login`);
  await cdp.evaluate(TOTP);
  const email = await cdp.evaluate(`(async () => {
    const rnd = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
    window.__va = { email: "demo-admin-" + rnd.slice(0, 8) + "@pantreg.test", password: "Pv!" + rnd + "Aa9" };
    const registered = await (await __post("register", { email: __va.email, password: __va.password, firstName: "Demo", lastName: "Admin", offersOptIn: false })).json();
    if (!registered.verificationToken) throw new Error("no verification token (IDENTITY_DEV_EXPOSE_TOKENS?)");
    await __post("verify-email", { token: registered.verificationToken });
    return __va.email;
  })()`);
  // Local-only role grant, the way tests/compose-smoke.ps1 grants staff roles.
  execFileSync("docker", ["exec", "shopclass-identity-db-1", "psql", "-v", "ON_ERROR_STOP=1", "-U", "identity", "-d", "identity", "-c",
    `INSERT INTO user_roles(user_id,role_name) SELECT id,'ADMIN' FROM users WHERE email='${email}' ON CONFLICT DO NOTHING`], { stdio: "ignore" });
  const enrolled = await cdp.evaluate(`(async () => {
    await __post("login", __va);
    const setup = await (await __post("mfa/setup", {})).json();
    const enabled = await __post("mfa/enable", { code: await __totp(setup.secret) });
    __va.secret = setup.secret;
    await __post("logout", {});
    return enabled.status;
  })()`);
  // A TOTP code is accepted once: sign in again in the next 30-second window.
  await sleep(30_000 - (Date.now() % 30_000) + 1_000);
  const login = await cdp.evaluate(`__post("login", { ...__va, totpCode: "" }).then(async () => (await __post("login", { email: __va.email, password: __va.password, totpCode: await __totp(__va.secret) })).status)`);
  if (enrolled !== 200 || login !== 200) throw new Error(`admin sign-in failed: mfa ${enrolled}, login ${login}`);
}

export async function signOut(cdp) {
  await cdp.go(`${SHOP}/login`);
  await cdp.evaluate(`fetch("/api/auth/logout", { method: "POST" }).then((r) => r.status)`);
}
