// Records what Chrome paints. Screencast frames come only when the page
// changes, each with the time it was painted; the clock turns that into video
// time, cutting out pauses and compressing slow motion.
import { mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createClock } from "./timeline.mjs";

const wallNow = () => Date.now() / 1000;

export async function startRecording(cdp, dir) {
  mkdirSync(dir, { recursive: true });
  const frames = [];
  const writes = [];
  let count = 0;
  let stopped = false;
  const clock = createClock(wallNow());

  const now = () => clock.now(wallNow());
  const save = (base64, t) => {
    const file = join(dir, `frame-${String(++count).padStart(5, "0")}.jpg`);
    writes.push(writeFile(file, Buffer.from(base64, "base64")));
    frames.push({ file, t });
  };
  const still = async () => {
    const t = now();
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
    save(data, t);
  };

  const off = cdp.onEvent((message) => {
    if (message.method !== "Page.screencastFrame") return;
    const { data, metadata, sessionId } = message.params;
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    if (stopped) return;
    const t = clock.map(metadata?.timestamp ?? wallNow());
    if (t !== null) save(data, t);
  });

  await still();
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1200, everyNthFrame: 1 });

  return {
    now,
    pause() { clock.pause(wallNow()); },
    async resume() { clock.resume(wallNow()); await still(); },
    /** 1 is real time; 0.5 means the browser plays a scene at half speed and the video shows it at full speed. */
    setRate(rate) { clock.setRate(rate, wallNow()); },
    async stop() {
      stopped = true;
      await cdp.send("Page.stopScreencast").catch(() => {});
      off();
      await Promise.all(writes);
      return [...frames].sort((a, b) => a.t - b.t);
    },
  };
}
