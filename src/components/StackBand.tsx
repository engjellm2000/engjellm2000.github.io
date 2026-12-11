/** Two rows of the tech stack drifting in opposite directions; scroll velocity speeds them up and skews them. */
import { Fragment, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity, wrap } from "motion/react";
import { calmMotion, reducedMotion } from "../lib/env";

const ROWS = [
  ["Go", "Kafka", "PostgreSQL", "Redis", "gRPC", "Kubernetes", "Prometheus", "Grafana"],
  ["TypeScript", "Python", "Node.js", "React", "Next.js", "RabbitMQ", "Stripe", "DuckDB", "FastAPI"],
];

function Row({ words, dir }: { words: string[]; dir: 1 | -1 }) {
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(vel, [-2500, 0, 2500], [6, 0, 6], { clamp: false });
  const skew = useTransform(vel, [-2500, 2500], [10 * dir, -10 * dir]);
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);
  const track = useRef<HTMLDivElement>(null);
  useAnimationFrame((_, delta) => {
    if (reducedMotion) return;
    base.set(base.get() + dir * (0.9 + Math.abs(boost.get())) * (delta / 1000) * 1.6);
  });
  const items = [...words, ...words];
  return (
    <div className="stackband-row">
      <motion.div className="stackband-track" ref={track} style={{ x, skewX: calmMotion ? 0 : skew }}>
        {items.map((w, i) => (
          <Fragment key={i}><span className={i % 2 ? "o" : ""}>{w}</span><i /></Fragment>
        ))}
      </motion.div>
    </div>
  );
}

export function StackBand() {
  return (
    <div className="stackband" aria-hidden="true">
      <Row words={ROWS[0]} dir={-1} />
      <Row words={ROWS[1]} dir={1} />
    </div>
  );
}
