import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCues, fillVars, toVtt } from "../lib/captions.mjs";

const texts = { a: { de: "Eins", en: "One", sq: "Një" }, b: { de: "Zwei", en: "Two", sq: "Dy" } };

test("a caption runs from its mark to the next mark, and null ends it", () => {
  const marks = [{ t: 1, key: "a" }, { t: 4, key: "b" }, { t: 7, key: null }];
  assert.deepEqual(buildCues(marks, texts, 9, "en"), [
    { start: 1, end: 4, text: "One" },
    { start: 4, end: 7, text: "Two" },
  ]);
});

test("the last caption runs to the end of the video", () => {
  assert.deepEqual(buildCues([{ t: 2, key: "a" }], texts, 5, "sq"), [{ start: 2, end: 5, text: "Një" }]);
});

test("a key without text in every language is refused", () => {
  assert.throws(() => buildCues([{ t: 0, key: "missing" }], texts, 5, "de"), /missing/);
});

test("WebVTT with millisecond times and escaped text", () => {
  const vtt = toVtt([{ start: 1.5, end: 64, text: "Fast & <sicher>" }]);
  assert.equal(vtt, "WEBVTT\n\n1\n00:00:01.500 --> 00:01:04.000\nFast &amp; &lt;sicher&gt;\n");
});

test("values measured during the recording are filled into every language", () => {
  const filled = fillVars({ x: { de: "{n} Services in {ms} ms", en: "{n} services in {ms} ms", sq: "{n} shërbime në {ms} ms" } }, { n: 14, ms: 560 });
  assert.deepEqual(filled.x, { de: "14 Services in 560 ms", en: "14 services in 560 ms", sq: "14 shërbime në 560 ms" });
});

test("a placeholder without a measured value is refused", () => {
  assert.throws(() => fillVars({ x: { de: "{n}", en: "{n}", sq: "{n}" } }, {}), /\{n\}/);
});
