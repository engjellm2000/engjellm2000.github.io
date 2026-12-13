import type { MotionLevel } from "./env";

export type PlayerState = "idle" | "playing" | "paused" | "ended";

/** Share of the video that must be on screen before it plays by itself. */
export const ON_SCREEN = 0.6;

/**
 * What a project video does when its visibility changes: plays by itself only
 * with full motion, at least 60 % on screen and not paused by the visitor;
 * pauses once mostly off screen; otherwise leaves things as they are.
 */
export function autoplayDecision(level: MotionLevel, visibleRatio: number, userPaused: boolean): "play" | "pause" | "hold" {
  if (visibleRatio < ON_SCREEN) return "pause";
  return level === "full" && !userPaused ? "play" : "hold";
}

/** 58.4 → "0:58". */
export function formatTime(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A finished video that is moved back is no longer finished: it waits, paused, at the new position. */
export function stateAfterSeek(state: PlayerState): PlayerState {
  return state === "ended" ? "paused" : state;
}
