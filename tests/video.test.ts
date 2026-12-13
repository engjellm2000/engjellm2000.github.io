import { test } from "node:test";
import assert from "node:assert/strict";
import { autoplayDecision, formatTime, stateAfterSeek } from "../src/lib/video.ts";

test("plays by itself only with full motion, mostly on screen and not paused by the visitor", () => {
  assert.equal(autoplayDecision("full", 0.7, false), "play");
});

test("a video the visitor paused stays paused when it comes back into view", () => {
  assert.equal(autoplayDecision("full", 0.9, true), "hold");
});

test("with reduced or no motion nothing plays by itself", () => {
  assert.equal(autoplayDecision("calm", 1, false), "hold");
  assert.equal(autoplayDecision("off", 1, false), "hold");
});

test("a video that is mostly off screen pauses", () => {
  assert.equal(autoplayDecision("full", 0.3, false), "pause");
  assert.equal(autoplayDecision("calm", 0.2, false), "pause");
});

test("exactly 60 % on screen counts as on screen", () => {
  assert.equal(autoplayDecision("full", 0.6, false), "play");
});

test("lengths read as minutes and seconds", () => {
  assert.equal(formatTime(0), "0:00");
  assert.equal(formatTime(58.4), "0:58");
  assert.equal(formatTime(61), "1:01");
  assert.equal(formatTime(Number.NaN), "0:00");
});

test("moving a finished video back leaves it paused at the new position", () => {
  assert.equal(stateAfterSeek("ended"), "paused");
  assert.equal(stateAfterSeek("playing"), "playing");
  assert.equal(stateAfterSeek("paused"), "paused");
  assert.equal(stateAfterSeek("idle"), "idle");
});
