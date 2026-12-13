// Records one project's video from the running project and writes what the
// site plays: public/videos/<id>.mp4, <id>.jpg (poster) and <id>.<lang>.vtt.
//
//   node record.mjs <id> [--out <dir>] [--crf <n>]
//
// projects/<id>.mjs exports scenes(stage) (recorded), optionally prepare(stage)
// (not recorded) and posterAt (seconds, or { key, after } after a caption); projects/<id>.captions.json holds the
// caption texts in every language, keyed as the scenes mark them.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launchChrome } from "./lib/cdp.mjs";
import { startRecording } from "./lib/recorder.mjs";
import { encode, ffmpeg, poster } from "./lib/encode.mjs";
import { buildCues, fillVars, LANGS, toVtt } from "./lib/captions.mjs";
import { posterTime } from "./lib/timeline.mjs";
import { createStage } from "./lib/stage.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const id = args[0];
const opt = (name, fallback) => { const i = args.indexOf(name); return i > 0 ? args[i + 1] : fallback; };
if (!id) { console.error("usage: node record.mjs <id> [--out <dir>] [--crf <n>]"); process.exit(2); }

const project = await import(pathToFileURL(join(here, "projects", `${id}.mjs`)).href);
const texts = JSON.parse(readFileSync(join(here, "projects", `${id}.captions.json`), "utf8"));
const outDir = resolve(opt("--out", join(here, "..", "public", "videos")));
const frameDir = join(here, ".frames", id);
const reviewDir = join(here, ".frames", `${id}-review`);
for (const d of [frameDir, reviewDir]) rmSync(d, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
mkdirSync(reviewDir, { recursive: true });

const marks = [];
let frames, end, stage;
const cdp = await launchChrome();
try {
  stage = await createStage(cdp, marks);
  await project.prepare?.(stage);
  const rec = await startRecording(cdp, frameDir);
  stage.attach(rec);
  await project.scenes(stage);
  end = rec.now();
  frames = await rec.stop();
} finally {
  await cdp.close();
}

const used = new Set(marks.map((m) => m.key).filter(Boolean));
for (const key of Object.keys(texts)) if (!used.has(key)) console.warn(`caption "${key}" is never shown`);

const mp4 = join(outDir, `${id}.mp4`);
await encode(frameDir, frames, end, mp4, { crf: Number(opt("--crf", 26)) });
await poster(mp4, posterTime(project.posterAt, marks, end), join(outDir, `${id}.jpg`));
const filled = fillVars(texts, stage.vars);
for (const lang of LANGS) writeFileSync(join(outDir, `${id}.${lang}.vtt`), toVtt(buildCues(marks, filled, end, lang)));

// A still from inside every caption, to check each scene for personal data before publishing.
let n = 0;
for (const m of marks.filter((m) => m.key)) {
  await ffmpeg(["-y", "-ss", (m.t + 1).toFixed(2), "-i", mp4, "-frames:v", "1", "-vf", "scale=960:-2", "-q:v", "5", join(reviewDir, `${String(++n).padStart(2, "0")}-${m.key}.jpg`)]);
}
writeFileSync(join(reviewDir, "marks.json"), JSON.stringify({ end, marks }, null, 2));

const mb = (statSync(mp4).size / 1e6).toFixed(2);
console.log(`${id}: ${end.toFixed(1)} s, ${mb} MB, ${frames.length} frames (${(frames.length / end).toFixed(0)}/s), ${used.size} captions → ${outDir}`);
console.log(`review stills: ${reviewDir}`);
