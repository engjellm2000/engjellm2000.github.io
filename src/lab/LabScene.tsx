/**
 * 3D view of ShopClass: ten services around a Kafka bus. Packets fly along node → bus → node,
 * services light up when they send or receive, bloom makes emissive parts glow.
 */
import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, Html, Line, RoundedBox, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { live, NODE_IDS, type NodeId, type Packet } from "./engine";
import { calmMotion, pointer, reducedMotion } from "../lib/env";

type Slot = { p: THREE.Vector3; edge: THREE.Vector3; anchor: THREE.Vector3 };
type Layout = { vertical: boolean; nodes: Record<NodeId, Slot>; bus: [THREE.Vector3, THREE.Vector3]; half: [number, number] };

const BOX: [number, number, number] = [2.05, 0.72, 0.62];

function makeLayout(vertical: boolean): Layout {
  const nodes = {} as Record<NodeId, Slot>;
  NODE_IDS.forEach((id, i) => {
    const row = i < 5 ? 0 : 1, col = i % 5;
    if (vertical) {
      const x = row === 0 ? -2.0 : 2.0, y = 4.7 - col * 2.35;
      nodes[id] = { p: new THREE.Vector3(x, y, 0), edge: new THREE.Vector3(x + (row === 0 ? 1 : -1) * BOX[0] / 2, y, 0), anchor: new THREE.Vector3(0, y, 0) };
    } else {
      const x = -5.3 + col * 2.65, y = row === 0 ? 2.35 : -2.35;
      nodes[id] = { p: new THREE.Vector3(x, y, 0), edge: new THREE.Vector3(x, y + (row === 0 ? -1 : 1) * BOX[1] / 2, 0), anchor: new THREE.Vector3(x, 0, 0) };
    }
  });
  const bus: [THREE.Vector3, THREE.Vector3] = vertical
    ? [new THREE.Vector3(0, 5.8, 0), new THREE.Vector3(0, -5.8, 0)]
    : [new THREE.Vector3(-6.8, 0, 0), new THREE.Vector3(6.8, 0, 0)];
  return { vertical, nodes, bus, half: vertical ? [3.75, 6.0] : [7.0, 3.1] };
}

/* ------------------------------------------------------------------ camera */
function CameraRig({ layout, host }: { layout: Layout; host: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  const born = useRef(performance.now());
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const aspect = size.width / size.height;
    const dist = Math.max(layout.half[0] / (tan * aspect), layout.half[1] / tan) * 0.96;
    const k = reducedMotion ? 1 : Math.min(1, (performance.now() - born.current) / 2400);
    const intro = 1 - (1 - k) ** 3;
    let px = 0, py = 0;
    const r = host.current?.getBoundingClientRect();
    if (r && pointer.active && !calmMotion) {
      px = THREE.MathUtils.clamp((pointer.x - (r.left + r.width / 2)) / r.width, -1, 1);
      py = THREE.MathUtils.clamp((pointer.y - (r.top + r.height / 2)) / r.height, -1, 1);
    }
    const sway = calmMotion ? 0 : Math.sin(performance.now() / 4200) * 0.35;
    const orbit = (1 - intro) * 0.9 + (layout.vertical ? 0.12 : 0.26) + px * 0.18 + sway * 0.1;
    const d = dist * (1 + (1 - intro) * 0.55);
    const lift = layout.vertical ? 0.22 : 0.5;
    const target = new THREE.Vector3(Math.sin(orbit) * d, dist * lift + (1 - intro) * 3 - py * 1.4, Math.cos(orbit) * d);
    cam.position.lerp(target, reducedMotion ? 1 : 0.08);
    cam.lookAt(look);
  });
  return null;
}

/* ------------------------------------------------------------------ service node */
const FLASH: Record<string, { color: string; level: number }> = {
  send: { color: "#5b7cff", level: 0.9 },
  hot: { color: "#8fa2ff", level: 1.7 },
  held: { color: "#fbbf24", level: 1.5 },
  dup: { color: "#ff5d6c", level: 1.8 },
};

function ServiceNode({ id, slot }: { id: NodeId; slot: Slot }) {
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);
  const label = useRef<HTMLSpanElement>(null);
  const ring = useRef<THREE.Mesh>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const lastUntil = useRef(0);
  const ringStart = useRef(-1e9);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const f = live.flashes[id];
    const now = performance.now();
    // shockwave when an event arrives
    if (f && f.until !== lastUntil.current) {
      lastUntil.current = f.until;
      if (f.cls !== "send") { ringStart.current = now; ringMat.current?.color.set(FLASH[f.cls].color); }
    }
    const rk = (now - ringStart.current) / 750;
    if (ring.current && ringMat.current) {
      ring.current.visible = rk >= 0 && rk < 1;
      if (ring.current.visible) { ring.current.scale.setScalar(1 + rk * 1.6); ringMat.current.opacity = (1 - rk) * 0.8; }
    }
    const on = f && f.until > now ? FLASH[f.cls] : null;
    const pulse = on && f!.cls === "held" ? 0.6 + 0.4 * Math.sin(now / 160) : 1;
    if (body.current) {
      const goal = on ? on.level * pulse : 0.05;
      body.current.emissiveIntensity += (goal - body.current.emissiveIntensity) * 0.15;
      if (on) body.current.emissive.set(on.color);
    }
    if (led.current) led.current.color.lerp(tmp.set(on ? on.color : "#39415e"), 0.2);
    if (label.current) label.current.dataset.state = on ? f!.cls : "";
  });
  return (
    <group position={slot.p}>
      <RoundedBox args={BOX} radius={0.13} smoothness={4}>
        <meshStandardMaterial ref={body} color="#151a30" emissive="#2346e0" emissiveIntensity={0.05} metalness={0.45} roughness={0.32} />
      </RoundedBox>
      <mesh ref={ring} visible={false}>
        <ringGeometry args={[1.12, 1.2, 64]} />
        <meshBasicMaterial ref={ringMat} transparent toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-BOX[0] / 2 + 0.22, 0, BOX[2] / 2 + 0.01]}>
        <circleGeometry args={[0.065, 20]} />
        <meshBasicMaterial ref={led} color="#39415e" toneMapped={false} />
      </mesh>
      <Html center position={[0.12, 0, BOX[2] / 2 + 0.02]} zIndexRange={[20, 0]} pointerEvents="none">
        <span ref={label} className="lab3d-node">{id}</span>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------ kafka bus */
function Bus({ layout }: { layout: Layout }) {
  const [a, b] = layout.bus;
  const len = a.distanceTo(b);
  const flow = useRef<THREE.InstancedMesh>(null);
  const N = 46;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const offsets = useMemo(() => Array.from({ length: N }, (_, i) => (i / N + Math.random() * 0.01) % 1), []);
  useFrame(() => {
    const m = flow.current;
    if (!m) return;
    const t = reducedMotion ? 0 : performance.now() / 9000;
    offsets.forEach((o, i) => {
      const k = (o + t) % 1;
      dummy.position.lerpVectors(a, b, k);
      const s = 0.5 + 0.5 * Math.sin(k * Math.PI);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <group>
      <mesh position={mid} rotation={layout.vertical ? [0, 0, 0] : [0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, len, 12]} />
        <meshBasicMaterial color="#3d5cff" toneMapped={false} />
      </mesh>
      <mesh position={mid} rotation={layout.vertical ? [0, 0, 0] : [0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, len, 16, 1, true]} />
        <meshBasicMaterial color="#2346e0" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <instancedMesh ref={flow} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color="#b4c1ff" toneMapped={false} />
      </instancedMesh>
      <Html position={layout.vertical ? [0.35, a.y + 0.1, 0] : [a.x + 0.1, 0.32, 0]} zIndexRange={[20, 0]} pointerEvents="none">
        <span className="lab3d-bus">kafka</span>
      </Html>
      {NODE_IDS.map((id) => (
        <Line key={id} points={[layout.nodes[id].edge, layout.nodes[id].anchor]} color="#2c355c" lineWidth={1} dashed dashSize={0.1} gapSize={0.09} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ packets */
const POOL = 14, TAIL = 7;
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

function pathOf(p: Packet, layout: Layout): THREE.Vector3[] {
  const a = layout.nodes[p.from], b = layout.nodes[p.to];
  return p.direct ? [a.p, b.p] : [a.edge, a.anchor, b.anchor, b.edge];
}
function pointOn(pts: THREE.Vector3[], k: number, out: THREE.Vector3) {
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); segs.push(d); total += d; }
  let dist = THREE.MathUtils.clamp(k, 0, 1) * total, i = 0;
  while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i++; }
  return out.lerpVectors(pts[i], pts[i + 1], segs[i] ? dist / segs[i] : 0);
}

function Packets({ layout }: { layout: Layout }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const heads = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const tails = useRef<(THREE.InstancedMesh | null)[]>([]);
  const chips = useRef<(HTMLSpanElement | null)[]>([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const now = performance.now();
    const list = live.packets.slice(-POOL);
    for (let s = 0; s < POOL; s++) {
      const g = groups.current[s], chip = chips.current[s];
      const p = list[s];
      if (!g) continue;
      if (!p) { g.visible = false; if (chip) chip.style.opacity = "0"; continue; }
      g.visible = true;
      const pts = pathOf(p, layout);
      const k = (now - p.start) / p.dur;
      pointOn(pts, ease(k), v);
      g.position.copy(v);
      heads.current[s]?.color.set(p.color);
      const tail = tails.current[s];
      if (tail) {
        for (let j = 0; j < TAIL; j++) {
          pointOn(pts, ease(Math.max(0, k - (j + 1) * 0.022)), dummy.position);
          dummy.position.sub(v);
          dummy.scale.setScalar(1 - (j + 1) / (TAIL + 1));
          dummy.updateMatrix();
          tail.setMatrixAt(j, dummy.matrix);
        }
        tail.instanceMatrix.needsUpdate = true;
        (tail.material as THREE.MeshBasicMaterial).color.set(p.color);
      }
      if (chip) {
        if (chip.textContent !== p.label) chip.textContent = p.label;
        chip.style.borderColor = p.color;
        chip.style.opacity = p.label === "metrics" ? "0.55" : "1";
      }
    }
  });
  return (
    <>
      {Array.from({ length: POOL }, (_, s) => (
        <group key={s} ref={(el) => { groups.current[s] = el; }} visible={false}>
          <mesh>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshBasicMaterial ref={(el) => { heads.current[s] = el; }} toneMapped={false} />
          </mesh>
          <instancedMesh ref={(el) => { tails.current[s] = el; }} args={[undefined, undefined, TAIL]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshBasicMaterial toneMapped={false} transparent opacity={0.55} />
          </instancedMesh>
          <Html center position={[0, 0.42, 0]} zIndexRange={[30, 0]} pointerEvents="none">
            <span ref={(el) => { chips.current[s] = el; }} className="lab3d-chip" />
          </Html>
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ scene */
export default function LabScene({ vertical, active, host }: { vertical: boolean; active: boolean; host: React.RefObject<HTMLDivElement | null> }) {
  const layout = useMemo(() => makeLayout(vertical), [vertical]);
  return (
    <Canvas
      className="lab3d-canvas"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 36, position: [0, 3, 16], near: 0.1, far: 120 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#0a0c14"]} />
      <fog attach="fog" args={["#0a0c14", 18, 40]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 8, 10]} intensity={1.4} />
      <pointLight position={[0, 0, 3]} intensity={18} distance={14} color="#4f6dff" />
      <CameraRig layout={layout} host={host} />
      <Bus layout={layout} />
      {NODE_IDS.map((id) => <ServiceNode key={id} id={id} slot={layout.nodes[id]} />)}
      <Packets layout={layout} />
      {!reducedMotion && <Sparkles count={90} scale={vertical ? [8, 13, 6] : [16, 8, 6]} size={2.2} speed={0.35} opacity={0.55} color="#8fa2ff" />}
      <Grid
        position={[0, vertical ? -6.8 : -3.6, 0]}
        args={[60, 60]}
        cellSize={0.6}
        cellThickness={0.6}
        cellColor="#161c36"
        sectionSize={3}
        sectionThickness={1}
        sectionColor="#24306a"
        fadeDistance={34}
        fadeStrength={1.6}
        infiniteGrid
      />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.42} luminanceSmoothing={0.25} intensity={1.6} radius={0.78} />
      </EffectComposer>
    </Canvas>
  );
}
