import { z } from "zod";
import type { Composition } from "../harness/composition/schema";

export const FLOOR = 98;
export const RUBRIC = {
  direction: "Can you identify the subject, intent and payoff without an explanation?",
  design: "Do the color, lighting, framing and visual language support the brief?",
  clarity: "Is every word or product detail readable at playback speed, without collisions?",
  motion: "Do the paths, transitions, spacing and holds feel intentional at full speed?",
  sound: "Do sound, silence, sync and dynamics serve the edit?",
} as const;
export type Shot = { id: string; from: number; durationInFrames: number };
export type Target = {
  width: number;
  height: number;
  fps: number;
  shots: Shot[];
  requiresAudio: boolean;
};
export type Proof = {
  fingerprint: string;
  sha256: string;
  frames: number;
  width: number;
  height: number;
  fps: number;
  shots: Shot[];
  audio: { lufs: number | null; peak: number | null } | null;
  blockers: string[];
};
const score = z.number().min(0).max(100);
export const Review = z
  .object({
    fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    reviewer: z.string().trim().min(2).max(120),
    watchedWithSound: z.literal(true),
    scores: z.record(z.enum(Object.keys(RUBRIC) as (keyof typeof RUBRIC)[]), score),
    shots: z.array(
      z
        .object({
          id: z.string(),
          frame: z.number().int().nonnegative(),
          score,
          note: z.string().trim().min(12).max(1000),
        })
        .strict(),
    ),
    blockers: z.array(z.string().trim().min(1).max(500)),
  })
  .strict();
export type Review = z.infer<typeof Review>;

export function reviewForm(proof: Proof) {
  return {
    fingerprint: proof.fingerprint,
    reviewer: "",
    watchedWithSound: false,
    scores: Object.fromEntries(Object.keys(RUBRIC).map((k) => [k, null])),
    shots: proof.shots.map(({ id, from, durationInFrames }) => ({
      id,
      frame: from + Math.floor(durationInFrames / 2),
      score: null,
      note: "",
    })),
    blockers: [],
  };
}

/** No inferred grades, rounding, or compensation between shots or disciplines. */
export function decide(proof: Proof, input?: unknown) {
  const blockers = [...proof.blockers];
  const review = Review.safeParse(input);
  if (!review.success || review.data.fingerprint !== proof.fingerprint) {
    blockers.push(
      input === undefined
        ? "Awaiting playback review."
        : review.success
          ? "This review belongs to another cut or render."
          : "Incomplete review. Check " +
            review.error.issues.map((i) => i.path.join(".") || "review").join(", ") +
            ".",
    );
    return { approved: false, score: null, blockers };
  }
  const { scores, shots, blockers: editorial } = review.data;
  if (
    shots.length !== proof.shots.length ||
    !shots.length ||
    proof.shots.some((shot, i) => {
      const view = shots[i];
      return (
        view.id !== shot.id ||
        view.frame < shot.from ||
        view.frame >= shot.from + shot.durationInFrames
      );
    })
  ) {
    return {
      approved: false,
      score: null,
      blockers: [...blockers, "Review every shot in order with a frame inside that shot."],
    };
  }
  blockers.push(...editorial);
  const results = [...Object.entries(scores), ...shots.map((s) => [s.id, s.score] as const)];
  for (const [name, value] of Object.entries(scores))
    if (value < FLOOR) blockers.push(name + " scored " + value + ". Revise and rescreen.");
  for (const { id, frame, score, note } of shots)
    if (score < FLOOR) blockers.push(id + " scored " + score + " at frame " + frame + ". " + note);
  return {
    approved: blockers.length === 0,
    score: Math.min(...results.map(([, value]) => value)),
    blockers,
  };
}

export function timelineIssues(shots: Shot[]) {
  const issues: string[] = [];
  if (!shots.length) issues.push("Add at least one shot.");
  const ids = new Set<string>();
  let next = 0;
  for (const shot of shots) {
    if (!shot.id.trim() || ids.has(shot.id))
      issues.push("Give each shot a unique ID. Check " + shot.id + ".");
    ids.add(shot.id);
    if (shot.from !== next) issues.push(shot.id + " must start at frame " + next + ".");
    next += shot.durationInFrames;
  }
  return issues;
}

export function preflight(c: Composition) {
  const issues = timelineIssues(c.clips);
  if (c.fps <= 0 || c.width <= 0 || c.height <= 0 || c.width % 2 || c.height % 2)
    issues.push("Use a positive frame rate and positive even dimensions.");
  if (c.delivery && (c.width !== 1080 || c.height !== 1920))
    issues.push("Set the vertical canvas to 1080 × 1920.");
  const end = c.clips.reduce((n, clip) => n + clip.durationInFrames, 0);
  let last = 0;
  for (const cue of c.narration?.captions ?? []) {
    if (!cue.text.trim() || cue.from < last || cue.to <= cue.from || cue.to > end)
      issues.push("Fix the caption at frame " + cue.from + ". Check text, overlap and out point.");
    last = cue.to;
  }
  for (const shot of c.clips) {
    if (
      shot.props.transition !== undefined &&
      !["cut", "push", "dissolve"].includes(shot.props.transition)
    )
      issues.push(shot.id + " needs a cut, push or dissolve.");
    if (
      shot.props.transitionPace !== undefined &&
      !["quick", "standard", "gradual"].includes(shot.props.transitionPace)
    )
      issues.push(shot.id + " needs a quick, standard or gradual transition pace.");
    if (shot.block === "Offset") {
      const { phase, heading, accent } = shot.props;
      if (
        (phase !== undefined && !["fan", "detail", "orbit", "signature"].includes(phase)) ||
        (heading !== undefined &&
          (typeof heading !== "string" || !heading.trim() || heading.length > 24)) ||
        (accent !== undefined && !/^#[a-f0-9]{6}$/i.test(accent))
      )
        issues.push(
          shot.id +
            " needs an Offset phase, short heading (up to 24 characters) and hex ink when provided.",
        );
    }
  }
  return issues;
}
