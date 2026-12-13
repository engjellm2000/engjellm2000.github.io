// Frames to a constant-30 fps H.264 MP4 that starts playing before it has fully loaded.
import { spawn } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { concatList, frameDurations } from "./timeline.mjs";

/** FFMPEG if set, else the copy winget installs (Gyan.FFmpeg), else ffmpeg on PATH. */
export const ffmpegPath = (() => {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const winget = join(process.env.LOCALAPPDATA ?? "", "Microsoft/WinGet/Links/ffmpeg.exe");
  return existsSync(winget) ? realpathSync(winget) : "ffmpeg";
})();

export function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => { err += d; });
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${err.slice(-800)}`))));
  });
}

export async function encode(dir, frames, end, outMp4, { crf = 26 } = {}) {
  const sorted = [...frames].sort((a, b) => a.t - b.t);
  const list = join(dir, "frames.ffconcat");
  writeFileSync(list, concatList(sorted.map((f) => f.file.replace(/\\/g, "/")), frameDurations(sorted, end)));
  await ffmpeg([
    "-y", "-f", "concat", "-safe", "0", "-i", list,
    "-vf", "scale=1920:1200:flags=lanczos,fps=30,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-tune", "animation",
    "-movflags", "+faststart", "-an", outMp4,
  ]);
}

export async function poster(mp4, atSeconds, outJpg) {
  await ffmpeg(["-y", "-ss", String(atSeconds), "-i", mp4, "-frames:v", "1", "-vf", "scale=1280:-2:flags=lanczos", "-q:v", "4", outJpg]);
}
