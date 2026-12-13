import { test } from "node:test";
import assert from "node:assert/strict";
import { concatList, frameDurations, posterTime } from "../lib/timeline.mjs";

test("each frame stays until the next one, the last until the end", () => {
  assert.deepEqual(frameDurations([{ t: 0 }, { t: 0.5 }, { t: 0.6 }], 1.6).map((d) => +d.toFixed(3)), [0.5, 0.1, 1]);
});

test("frames are ordered by time, whatever order they arrived in", () => {
  assert.deepEqual(frameDurations([{ t: 1 }, { t: 0 }], 2).map((d) => +d.toFixed(3)), [1, 1]);
});

test("a frame with the same time as the next one gets no time", () => {
  assert.deepEqual(frameDurations([{ t: 0 }, { t: 0 }, { t: 1 }], 2).map((d) => +d.toFixed(3)), [0, 1, 1]);
});

test("the concat list skips frames with no time and repeats the last file", () => {
  const list = concatList(["a.jpg", "b.jpg", "c.jpg"], [0.5, 0, 1]);
  assert.equal(list, "ffconcat version 1.0\nfile 'a.jpg'\nduration 0.500000\nfile 'c.jpg'\nduration 1.000000\nfile 'c.jpg'\n");
});

test("the poster can sit a moment after a caption starts", () => {
  assert.equal(posterTime({ key: "trace2", after: 1.5 }, [{ t: 2, key: "intro" }, { t: 30, key: "trace2" }], 60), 31.5);
});

test("a poster time in seconds is used as given", () => {
  assert.equal(posterTime(12, [], 60), 12);
});

test("without a usable poster time the poster comes from early in the video", () => {
  assert.equal(posterTime({ key: "missing" }, [], 60), 30);
  assert.equal(posterTime(undefined, [], 60), 8);
});
