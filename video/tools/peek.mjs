// Screenshots pages at the recording size, to plan scenes: node tools/peek.mjs <outDir> <url> [<url>...]
// A URL may end in "#y=<px>" to scroll before the shot.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { launchChrome, sleep } from "../lib/cdp.mjs";
const [out, ...urls] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const cdp = await launchChrome();
try {
  let i = 0;
  for (const raw of urls) {
    const [url, y] = raw.split("#y=");
    await cdp.go(url);
    await sleep(1500);
    if (y) { await cdp.evaluate(`scrollTo(0, ${Number(y)})`); await sleep(600); }
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    writeFileSync(join(out, `${String(++i).padStart(2, "0")}.jpg`), Buffer.from(data, "base64"));
    const h = await cdp.evaluate("document.scrollingElement.scrollHeight");
    console.log(i, url, y ?? 0, "height", h);
  }
} finally { await cdp.close(); }
