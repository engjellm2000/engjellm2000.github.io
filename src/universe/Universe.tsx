/**
 * Full-page WebGL universe. One point cloud sits behind the whole page and morphs into a new shape
 * for every section marked with data-station="<shape>": Kafka lanes, a language globe, one form per
 * project, a BPMN flow, skill orbits, the initials and a galaxy. Scroll drives the morph, the cursor
 * pushes points away, and every lab event sends a pulse through the lanes.
 */
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bpmn, cubeModules, funnel, galaxy, globe, hubSpokes, initials, lanes, orbits, ringClusters, type Shape } from "./shapes";
import { fold, LANG_COL, REPOS, useGitHub } from "../lib/github";
import { calmMotion, pointer, reducedMotion } from "../lib/env";
import { onTravel } from "../lab/engine";

/** dim: brightness behind this section (text-heavy sections get less). */
type Station = { shape: Shape; off: [number, number, number]; scale: number; dim: number };

const vertex = /* glsl */ `
  attribute vec3 posB;
  attribute vec3 colA;
  attribute vec3 colB;
  attribute float seed;
  uniform float uMix, uTime, uFlowA, uFlowB, uSize, uPixel, uScaleA, uScaleB, uMouseOn, uPulse, uPulseX;
  uniform vec3 uOffA, uOffB, uPulseCol;
  uniform vec2 uMouse;
  varying vec3 vCol;
  varying float vAlpha;

  vec3 flowLane(vec3 p, float on) {
    if (on < 0.5) return p;
    float sp = 0.5 + fract(seed * 7.13) * 1.4;
    p.x = mod(p.x + uTime * sp + 14.0, 28.0) - 14.0;
    p.y += sin(p.x * 0.32 + seed * 6.28 + uTime * 0.35) * 0.22;
    return p;
  }

  void main() {
    vec3 a = flowLane(position, uFlowA) * uScaleA + uOffA;
    vec3 b = flowLane(posB, uFlowB) * uScaleB + uOffB;
    // every point starts its morph at a slightly different moment -> the shape "dissolves" and re-forms
    float m = clamp(uMix * 1.7 - seed * 0.7, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(a, b, m);
    float bell = sin(m * 3.14159);
    p += vec3(sin(seed * 91.0 + uTime), cos(seed * 57.0 + uTime * 1.3), sin(seed * 13.0 + uTime * 0.7)) * bell * 1.8;
    p += vec3(sin(uTime * 0.6 + seed * 40.0), cos(uTime * 0.5 + seed * 30.0), sin(uTime * 0.4 + seed * 20.0)) * 0.035;

    vec4 world = modelMatrix * vec4(p, 1.0);
    vec2 d = world.xy - uMouse;
    float dist = length(d);
    float R = 2.2;
    if (dist < R) world.xy += normalize(d + 1e-4) * (R - dist) * 0.75 * uMouseOn;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    float sz = 0.55 + fract(seed * 3.7) * 0.9;
    gl_PointSize = uSize * uPixel * sz * sqrt(mix(uScaleA, uScaleB, m)) / -mv.z;

    vCol = mix(colA, colB, m);
    // pulse: a band of light sweeping left -> right when the lab emits an event
    float band = exp(-pow((world.x - uPulseX) * 0.9, 2.0)) * uPulse;
    vCol = mix(vCol, uPulseCol * 1.6, clamp(band, 0.0, 1.0));
    vAlpha = (0.45 + 0.55 * fract(seed * 11.0)) * (1.0 + band);
  }
`;

const fragment = /* glsl */ `
  varying vec3 vCol;
  varying float vAlpha;
  uniform float uOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(vCol, a * vAlpha * uOpacity);
  }
`;

function buildStations(N: number, mobile: boolean, wide: boolean, halfW: number) {
  const data = useGitHub.getState().data;
  const all: Record<string, number> = {};
  REPOS.forEach((r) => { for (const [k, v] of Object.entries(data[r].langs)) all[k] = (all[k] || 0) + v; });
  const shares = fold(all).shares.map((s) => {
    const n = parseInt(LANG_COL[s.key].slice(1), 16);
    return { pct: s.pct, color: [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as [number, number, number] };
  });
  // wide screens: shapes sit in the empty right-hand area; narrow screens: centred, further back and dimmer
  const side = wide ? halfW * 0.52 : 0;
  const z = wide ? -1.5 : -5;
  const sc = wide ? 1 : mobile ? 0.62 : 0.85;
  const k = wide ? 1 : 0.55;
  const st: Record<string, Station> = {
    lanes: { shape: lanes(N), off: [0, 0, 0], scale: 1, dim: 1 },
    globe: { shape: globe(N, shares), off: [side, 0, z], scale: sc, dim: 1 },
    // projects: large and far back, so the form frames the glass panel and glows through it
    shopclass: { shape: ringClusters(N), off: [0, 0, -7], scale: wide ? 2.5 : 1.3, dim: 1.25 * k },
    mitte: { shape: cubeModules(N), off: [0, 0, -7], scale: wide ? 2.4 : 1.2, dim: 1.25 * k },
    "bi-agent": { shape: funnel(N), off: [0, 0, -7], scale: wide ? 2.3 : 1.2, dim: 1.25 * k },
    thesis: { shape: hubSpokes(N), off: [0, 0, -7], scale: wide ? 2.4 : 1.2, dim: 1.25 * k },
    bpmn: { shape: bpmn(N), off: [0, wide ? -2.2 : 0, z - 1], scale: wide ? 0.95 : 0.55, dim: 0.75 * k },
    orbits: { shape: orbits(N), off: [0, 0, z - 1.5], scale: sc * 1.1, dim: 0.7 * k },
    // a huge ghostly "EM" behind the whole About section
    initials: { shape: initials(N), off: [0, 0, -8], scale: wide ? 2.6 : 1.5, dim: wide ? 0.8 : 0.5 },
    galaxy: { shape: galaxy(N), off: [side * 0.9, 0, z], scale: sc, dim: 0.9 * k },
  };
  return st;
}

function Cloud() {
  const { camera, size, gl } = useThree();
  const mobile = size.width < 720;
  const wide = size.width >= 1100;
  const N = mobile ? 6500 : 15000;
  // half the visible width at z = 0 (camera at z = 14, fov 45)
  const halfW = Math.round(Math.tan((22.5 * Math.PI) / 180) * 14 * (size.width / size.height) * 4) / 4;
  const stations = useMemo(() => buildStations(N, mobile, wide, halfW), [N, mobile, wide, halfW]);
  const points = useRef<THREE.Points>(null);
  const pair = useRef<[string, string]>(["", ""]);
  const spin = useRef(0);
  const dimNow = useRef(1);
  const pulse = useRef({ t: -10, col: new THREE.Color("#8fa2ff") });

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const s0 = stations.lanes.shape;
    g.setAttribute("position", new THREE.BufferAttribute(s0.pos.slice(), 3));
    g.setAttribute("posB", new THREE.BufferAttribute(s0.pos.slice(), 3));
    g.setAttribute("colA", new THREE.BufferAttribute(s0.col.slice(), 3));
    g.setAttribute("colB", new THREE.BufferAttribute(s0.col.slice(), 3));
    const seed = new Float32Array(N);
    for (let i = 0; i < N; i++) seed[i] = Math.random();
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    return g;
  }, [stations, N]);

  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMix: { value: 0 }, uTime: { value: 0 }, uFlowA: { value: 1 }, uFlowB: { value: 1 },
      uSize: { value: mobile ? 46 : 58 }, uPixel: { value: Math.min(devicePixelRatio, 1.75) },
      uScaleA: { value: 1 }, uScaleB: { value: 1 }, uOffA: { value: new THREE.Vector3() }, uOffB: { value: new THREE.Vector3() },
      uMouse: { value: new THREE.Vector2(999, 999) }, uMouseOn: { value: 0 }, uOpacity: { value: 0 },
      uPulse: { value: 0 }, uPulseX: { value: -20 }, uPulseCol: { value: new THREE.Color("#8fa2ff") },
    },
  }), [mobile]);

  useEffect(() => onTravel((c) => { pulse.current = { t: performance.now(), col: new THREE.Color(c) }; }), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  const load = (attr: string, src: Float32Array) => {
    const a = geo.getAttribute(attr) as THREE.BufferAttribute;
    (a.array as Float32Array).set(src);
    a.needsUpdate = true;
  };

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), d: new THREE.Vector3() }), []);
  const born = useRef(performance.now());

  useFrame((_, dt) => {
    const u = mat.uniforms;
    const now = performance.now();
    u.uTime.value = reducedMotion ? 0 : now / 1000;

    // which two stations are we between?
    const els = [...document.querySelectorAll<HTMLElement>("[data-station]")];
    const mid = innerHeight * 0.5;
    let i = 0, t = 0;
    const centers = els.map((e) => { const r = e.getBoundingClientRect(); return r.top + Math.min(r.height, innerHeight) / 2; });
    if (centers.length > 1) {
      if (mid <= centers[0]) { i = 0; t = 0; }
      else if (mid >= centers[centers.length - 1]) { i = centers.length - 2; t = 1; }
      else {
        while (i < centers.length - 2 && mid > centers[i + 1]) i++;
        t = (mid - centers[i]) / (centers[i + 1] - centers[i]);
      }
    }
    const a = els[i]?.dataset.station ?? "lanes", b = els[i + 1]?.dataset.station ?? a;
    if (pair.current[0] !== a || pair.current[1] !== b) {
      pair.current = [a, b];
      const A = stations[a] ?? stations.lanes, B = stations[b] ?? stations.lanes;
      load("position", A.shape.pos); load("colA", A.shape.col);
      load("posB", B.shape.pos); load("colB", B.shape.col);
      u.uFlowA.value = A.shape.flow; u.uFlowB.value = B.shape.flow;
      u.uScaleA.value = A.scale; u.uScaleB.value = B.scale;
      u.uOffA.value.set(...A.off); u.uOffB.value.set(...B.off);
      u.uMix.value = THREE.MathUtils.smoothstep(t, 0.3, 0.7); // no smoothing across a pair switch
    }
    // hold each shape while its section is read, morph in between
    const m = THREE.MathUtils.smoothstep(t, 0.3, 0.7);
    u.uMix.value += (m - u.uMix.value) * (reducedMotion ? 1 : 0.12);
    const A = stations[a] ?? stations.lanes, B = stations[b] ?? stations.lanes;
    const spinRate = THREE.MathUtils.lerp(A.shape.spin, B.shape.spin, u.uMix.value);
    const dimTarget = THREE.MathUtils.lerp(A.dim, B.dim, u.uMix.value);
    dimNow.current += (dimTarget - dimNow.current) * 0.08;
    u.uOpacity.value = Math.min(1, (now - born.current) / 1600) * dimNow.current;

    const pts = points.current;
    if (pts && !reducedMotion) {
      // spinning shapes turn continuously; flat ones (initials, BPMN, funnel, lanes) settle facing the viewer
      if (spinRate > 0.05) spin.current += dt * 0.12 * spinRate;
      else spin.current += (Math.round(spin.current / (Math.PI * 2)) * Math.PI * 2 - spin.current) * Math.min(1, dt * 2.5);
      const flowWeight = THREE.MathUtils.lerp(A.shape.flow, B.shape.flow, u.uMix.value);
      const px = pointer.active && !calmMotion ? (pointer.x / innerWidth - 0.5) : 0;
      const py = pointer.active && !calmMotion ? (pointer.y / innerHeight - 0.5) : 0;
      pts.rotation.y += (spin.current + px * 0.35 - pts.rotation.y) * 0.08;
      pts.rotation.x += (py * 0.22 + (1 - flowWeight) * 0.12 * Math.min(1, spinRate) - pts.rotation.x) * 0.06;
    }

    // cursor -> world point on the z = 0 plane
    if (pointer.active && !reducedMotion) {
      tmp.v.set((pointer.x / innerWidth) * 2 - 1, -(pointer.y / innerHeight) * 2 + 1, 0.5).unproject(camera);
      tmp.d.copy(tmp.v).sub(camera.position).normalize();
      const k = -camera.position.z / tmp.d.z;
      u.uMouse.value.set(camera.position.x + tmp.d.x * k, camera.position.y + tmp.d.y * k);
      u.uMouseOn.value += (1 - u.uMouseOn.value) * 0.1;
    } else u.uMouseOn.value *= 0.9;

    // lab pulse sweeps across
    const pt = (now - pulse.current.t) / 1400;
    u.uPulse.value = pt >= 0 && pt < 1 ? Math.sin(pt * Math.PI) * 0.9 : 0;
    u.uPulseX.value = -14 + pt * 28;
    u.uPulseCol.value.copy(pulse.current.col);
    gl.setClearColor(0x000000, 0);
  });

  return <points ref={points} geometry={geo} material={mat} />;
}

export function Universe() {
  return (
    <div className="universe" aria-hidden="true">
      <Canvas dpr={[1, 1.75]} camera={{ fov: 45, position: [0, 0, 14], near: 0.1, far: 80 }} gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}>
        <Cloud />
      </Canvas>
    </div>
  );
}

