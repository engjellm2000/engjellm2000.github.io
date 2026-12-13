import { test } from "node:test";
import assert from "node:assert/strict";
import { createClock } from "../lib/timeline.mjs";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("video time follows the wall clock from the start", () => {
  const c = createClock(100);
  close(c.now(102), 2);
  close(c.map(101.5), 1.5);
});

test("a pause is cut out, and frames painted during it are dropped", () => {
  const c = createClock(100);
  c.pause(101);
  c.resume(103);
  assert.equal(c.map(102), null);
  close(c.map(103.5), 1.5);
  close(c.now(104), 2);
  close(c.now(102), 1);
});

test("in slow motion video time runs at the given rate", () => {
  const c = createClock(100);
  c.setRate(0.5, 102);
  close(c.map(104), 3);
  c.setRate(1, 106);
  close(c.map(107), 5);
});

test("a frame painted before a change keeps the old rate", () => {
  const c = createClock(100);
  c.setRate(0.25, 102);
  close(c.map(101.9), 1.9);
});

test("frames painted before the start are dropped", () => {
  assert.equal(createClock(100).map(99.9), null);
});

test("slow motion carries on after a cut", () => {
  const c = createClock(100);
  c.setRate(0.5, 100);
  c.pause(102);
  c.resume(110);
  close(c.map(112), 2);
});
