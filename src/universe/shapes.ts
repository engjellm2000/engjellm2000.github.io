/**
 * Point-cloud shapes for the scroll-driven universe. Every generator returns exactly N points
 * (positions + colours), so the shader can morph any shape into any other.
 */
export type Shape = { pos: Float32Array; col: Float32Array; flow: number; spin: number };

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const PALETTE = {
  blue: hex("#4f6dff"), sky: hex("#8fa2ff"), ice: hex("#c9d3ff"), deep: hex("#2346e0"),
  orange: hex("#eb6834"), green: hex("#1baf7a"), amber: hex("#eda100"), pink: hex("#e87ba4"), cyan: hex("#5ad1ff"),
  go: hex("#2a78d6"), grey: hex("#a3a9b8"),
};

/** Deterministic PRNG so shapes look the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r: () => number) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

function make(N: number, flow: number, spin: number, fill: (i: number, r: () => number, p: number[], c: number[]) => void, seed: number): Shape {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const r = rng(seed), p = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    fill(i, r, p, c);
    pos.set(p, i * 3); col.set(c, i * 3);
  }
  return { pos, col, flow, spin };
}
const setC = (c: number[], rgb: [number, number, number], k = 1) => { c[0] = rgb[0] * k; c[1] = rgb[1] * k; c[2] = rgb[2] * k; };
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

/** Hero: events streaming along Kafka-like partition lanes (animated in the shader). */
export const lanes = (N: number) => make(N, 1, 0, (_, r, p, c) => {
  const lane = Math.floor(r() * 11);
  p[0] = -14 + r() * 28;
  p[1] = -4.6 + lane * 0.92 + gauss(r) * 0.06;
  p[2] = -3.5 + (lane % 4) * 0.9 + gauss(r) * 0.15;
  if (r() < 0.05) setC(c, pick(r, [PALETTE.orange, PALETTE.green, PALETTE.amber, PALETTE.pink, PALETTE.cyan]), 1.2);
  else setC(c, pick(r, [PALETTE.blue, PALETTE.sky, PALETTE.deep, PALETTE.ice]), 0.75);
}, 1);

/** Metrics: a globe whose latitude bands are the language shares of all repositories. */
export const globe = (N: number, shares: { color: [number, number, number]; pct: number }[]) => make(N, 0, 1, (i, r, p, c) => {
  const y = 1 - (2 * (i + 0.5)) / N, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
  const R = 3.3 + (r() < 0.08 ? r() * 0.8 : 0);
  p[0] = Math.cos(th) * rad * R; p[1] = y * R; p[2] = Math.sin(th) * rad * R;
  let acc = 0; const k = (1 - y) / 2 * 100;
  let col = shares[shares.length - 1].color;
  for (const s of shares) { acc += s.pct; if (k <= acc) { col = s.color; break; } }
  setC(c, col, 0.9 + r() * 0.3);
}, 2);

/** ShopClass: 20 service clusters around a Kafka ring. */
export const ringClusters = (N: number) => make(N, 0, 1, (_, r, p, c) => {
  const R = 4.2;
  if (r() < 0.22) {
    const a = r() * Math.PI * 2;
    p[0] = Math.cos(a) * R; p[1] = gauss(r) * 0.05; p[2] = Math.sin(a) * R;
    setC(c, PALETTE.ice, 1.1);
  } else {
    const k = Math.floor(r() * 20), a = (k / 20) * Math.PI * 2;
    p[0] = Math.cos(a) * R + gauss(r) * 0.28; p[1] = gauss(r) * 0.28 + (k % 2 ? 0.55 : -0.55); p[2] = Math.sin(a) * R + gauss(r) * 0.28;
    setC(c, k === 0 ? PALETTE.orange : PALETTE.blue, 0.8 + r() * 0.4);
  }
  // tilt the ring towards the viewer
  const y = p[1], z = p[2], t = 0.5;
  p[1] = y * Math.cos(t) - z * Math.sin(t); p[2] = y * Math.sin(t) + z * Math.cos(t);
}, 3);

/** MITTE: a modular monolith — an outer cube frame with six module blocks inside. */
export const cubeModules = (N: number) => make(N, 0, 1, (_, r, p, c) => {
  if (r() < 0.35) {
    // edges of the outer cube
    const s = 3.2, axis = Math.floor(r() * 3), sx = r() < 0.5 ? -s : s, sy = r() < 0.5 ? -s : s;
    const t = -s + r() * 2 * s;
    if (axis === 0) { p[0] = t; p[1] = sx; p[2] = sy; } else if (axis === 1) { p[0] = sx; p[1] = t; p[2] = sy; } else { p[0] = sx; p[1] = sy; p[2] = t; }
    setC(c, PALETTE.ice, 0.9);
  } else {
    const m = Math.floor(r() * 6), cx = -1.7 + (m % 3) * 1.7, cy = m < 3 ? 0.95 : -0.95;
    const face = Math.floor(r() * 3), u = (r() - 0.5) * 1.3, v = (r() - 0.5) * 1.3, w = r() < 0.5 ? -0.65 : 0.65;
    const q = face === 0 ? [w, u, v] : face === 1 ? [u, w, v] : [u, v, w];
    p[0] = cx + q[0]; p[1] = cy + q[1]; p[2] = q[2];
    setC(c, m === 3 ? PALETTE.amber : PALETTE.green, 0.8 + r() * 0.4);
  }
}, 4);

/** BI Agent: a funnel that narrows raw data into one bright, evidence-backed finding. */
export const funnel = (N: number) => make(N, 0, 0, (_, r, p, c) => {
  const k = r();
  if (k < 0.82) {
    const t = r(), x = -5.5 + t * 8, rad = 3.2 * (1 - t) ** 1.4 + 0.15, a = r() * Math.PI * 2;
    p[0] = x; p[1] = Math.cos(a) * rad; p[2] = Math.sin(a) * rad;
    setC(c, t > 0.85 ? PALETTE.amber : PALETTE.sky, 0.6 + t * 0.6);
  } else {
    p[0] = 3.2 + gauss(r) * 0.35; p[1] = gauss(r) * 0.35; p[2] = gauss(r) * 0.35;
    setC(c, PALETTE.amber, 1.4);
  }
}, 5);

/** Thesis: an API gateway hub with eight services connected over RabbitMQ spokes. */
export const hubSpokes = (N: number) => make(N, 0, 1, (_, r, p, c) => {
  const k = r(), R = 3.9;
  if (k < 0.22) {
    const u = gauss(r), v = gauss(r), w = gauss(r), l = Math.hypot(u, v, w) || 1;
    p[0] = (u / l) * 1.05; p[1] = (v / l) * 1.05; p[2] = (w / l) * 1.05;
    setC(c, PALETTE.pink, 1.2);
  } else if (k < 0.7) {
    const s = Math.floor(r() * 8), a = (s / 8) * Math.PI * 2;
    p[0] = Math.cos(a) * R + gauss(r) * 0.3; p[1] = Math.sin(a) * R + gauss(r) * 0.3; p[2] = gauss(r) * 0.3;
    setC(c, PALETTE.blue, 0.9);
  } else {
    const s = Math.floor(r() * 8), a = (s / 8) * Math.PI * 2, t = 0.25 + r() * 0.7;
    p[0] = Math.cos(a) * R * t; p[1] = Math.sin(a) * R * t; p[2] = gauss(r) * 0.04;
    setC(c, PALETTE.ice, 0.7);
  }
  const y = p[1], z = p[2], t2 = 0.85;
  p[1] = y * Math.cos(t2) - z * Math.sin(t2); p[2] = y * Math.sin(t2) + z * Math.cos(t2);
}, 6);

/** Business analysis: a BPMN flow — tasks, a gateway diamond and sequence arrows. */
export const bpmn = (N: number) => make(N, 0, 0, (_, r, p, c) => {
  const k = r();
  const tasks = [-5.4, -2.7, 2.7, 5.4];
  if (k < 0.62) {
    const cx = pick(r, tasks), w = 1.05, h = 0.6, t = r() * 4;
    if (t < 1) { p[0] = cx - w + 2 * w * t; p[1] = h; } else if (t < 2) { p[0] = cx - w + 2 * w * (t - 1); p[1] = -h; }
    else if (t < 3) { p[0] = cx - w; p[1] = -h + 2 * h * (t - 2); } else { p[0] = cx + w; p[1] = -h + 2 * h * (t - 3); }
    p[2] = gauss(r) * 0.05;
    setC(c, PALETTE.orange, 0.9 + r() * 0.3);
  } else if (k < 0.8) {
    const t = r() * 4, s = 0.85, q = t % 1, side = Math.floor(t);
    const pts = [[0, s], [s, 0], [0, -s], [-s, 0], [0, s]];
    p[0] = pts[side][0] + (pts[side + 1][0] - pts[side][0]) * q; p[1] = pts[side][1] + (pts[side + 1][1] - pts[side][1]) * q; p[2] = 0;
    setC(c, PALETTE.amber, 1.2);
  } else {
    const [a, b] = pick(r, [[-4.35, -3.75], [-1.65, -0.85], [0.85, 1.65], [3.75, 4.35]]);
    p[0] = a + (b - a) * r(); p[1] = 0; p[2] = 0;
    setC(c, PALETTE.ice, 0.8);
  }
}, 7);

/** Skills: six tilted orbits around a nucleus — one per skill area. */
export const orbits = (N: number) => make(N, 0, 1, (_, r, p, c) => {
  if (r() < 0.12) {
    p[0] = gauss(r) * 0.4; p[1] = gauss(r) * 0.4; p[2] = gauss(r) * 0.4;
    setC(c, PALETTE.ice, 1.3);
    return;
  }
  const o = Math.floor(r() * 6), R = 2.2 + o * 0.42, a = r() * Math.PI * 2;
  let x = Math.cos(a) * R, y = Math.sin(a) * R * 0.32, z = Math.sin(a) * R;
  y += gauss(r) * 0.03;
  const rot = (o / 6) * Math.PI;
  const x2 = x * Math.cos(rot) - y * Math.sin(rot); y = x * Math.sin(rot) + y * Math.cos(rot); x = x2;
  p[0] = x; p[1] = y; p[2] = z * 0.6;
  setC(c, [PALETTE.blue, PALETTE.green, PALETTE.amber, PALETTE.pink, PALETTE.cyan, PALETTE.orange][o], 0.85);
}, 8);

/** About: the initials "EM", sampled from text and extruded into depth. */
export function initials(N: number): Shape {
  const W = 360, H = 180;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.font = "800 150px 'Bricolage Grotesque', 'Segoe UI', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("EM", W / 2, H / 2 + 6);
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
  if (!pts.length) pts.push([W / 2, H / 2]);
  return make(N, 0, 0, (_, r, p, c) => {
    const [x, y] = pts[Math.floor(r() * pts.length)];
    p[0] = (x - W / 2) / 26 + (r() - 0.5) * 0.06; p[1] = -(y - H / 2) / 26 + (r() - 0.5) * 0.06; p[2] = (r() - 0.5) * 0.9;
    setC(c, r() < 0.5 ? PALETTE.ice : PALETTE.sky, 0.9 + r() * 0.3);
  }, 9);
}

/** Contact: a two-armed galaxy spiralling into its core. */
export const galaxy = (N: number) => make(N, 0, 1.6, (_, r, p, c) => {
  const arm = r() < 0.5 ? 0 : Math.PI, d = r() ** 1.6 * 6.2;
  const a = arm + d * 0.95 + gauss(r) * 0.22;
  p[0] = Math.cos(a) * d; p[2] = Math.sin(a) * d; p[1] = gauss(r) * (0.35 - d * 0.03);
  const t = d / 6.2;
  setC(c, t < 0.25 ? PALETTE.ice : t < 0.6 ? PALETTE.blue : PALETTE.pink, 1.25 - t * 0.5);
  const y = p[1], z = p[2], tilt = 1.05;
  p[1] = y * Math.cos(tilt) - z * Math.sin(tilt); p[2] = y * Math.sin(tilt) + z * Math.cos(tilt);
}, 10);
