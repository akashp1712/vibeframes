import type { Shot } from "@/quality/policy";

export type Focus = { kind: "shot" | "cut"; id: string };

// Both endpoints are inclusive. A cut includes the end of the outgoing shot,
// the transition itself and enough of the new shot to see the movement settle.
export function previewRange(shots: Shot[], fps: number, focus?: Focus) {
  if (!focus) return;
  const index = shots.findIndex((s) => s.id === focus.id);
  const shot = shots[index];
  if (!shot) return;
  let start = shot.from;
  let end = start + shot.durationInFrames - 1;
  if (focus.kind === "cut") {
    if (!index) return;
    start = Math.max(shots[index - 1].from, shot.from - Math.max(1, Math.round(0.6 * fps)));
    end = Math.min(end, shot.from + Math.max(1, Math.round(fps)) - 1);
  }
  if (end <= start) return;
  return { start, end, index, kind: focus.kind };
}

export function matchFrame(frame: number, source: Shot, target: Shot) {
  const t = Math.max(
    0,
    Math.min(1, (frame - source.from) / Math.max(1, source.durationInFrames - 1)),
  );
  return target.from + Math.round(t * (target.durationInFrames - 1));
}
