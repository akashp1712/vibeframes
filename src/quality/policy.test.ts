import { describe, expect, it } from "vitest";
import { decide, preflight, type Proof, type Review } from "./policy";
import { DEMO_FILM } from "../features/films/schema";
import { fingerprint, targetFor } from "./inspect";
import { CompositionSchema } from "../harness/composition/schema";
import offset from "../../examples/offset.json";

const proof: Proof = {
  sha256: "a".repeat(64),
  fingerprint: "b".repeat(64),
  width: 1920,
  height: 1080,
  fps: 30,
  frames: 90,
  shots: [
    { id: "first", from: 0, durationInFrames: 45 },
    { id: "last", from: 45, durationInFrames: 45 },
  ],
  audio: null,
  blockers: [],
};
const review: Review = {
  fingerprint: proof.fingerprint,
  reviewer: "Test fixture",
  watchedWithSound: true,
  blockers: [],
  scores: { clarity: 100, direction: 100, design: 100, motion: 100, sound: 100 },
  shots: proof.shots.map((s) => ({
    id: s.id,
    frame: s.from,
    score: 98,
    note: "Checked the type and spacing.",
  })),
};

describe("motion release policy", () => {
  it("holds unreviewed cuts and does not invent a score", () => {
    expect(decide(proof)).toMatchObject({ score: null, approved: false });
  });
  it("accepts exactly 98 and never averages or rounds a weakness away", () => {
    expect(decide(proof, review)).toMatchObject({ approved: true, score: 98 });
    for (const key of Object.keys(review.scores)) {
      for (const score of [0, 91, 97.99, 97.9999, 101, NaN, Infinity, "99", null]) {
        expect(
          decide(proof, { ...review, scores: { ...review.scores, [key]: score } }).approved,
        ).toBe(false);
      }
    }
    expect(
      decide(proof, {
        ...review,
        shots: review.shots.map((s, i) => (i ? s : { ...s, score: 97 })),
      }),
    ).toMatchObject({ approved: false, score: 97 });
  });
  it("requires evidence from this cut, every shot and actual playback", () => {
    for (const update of [
      { fingerprint: "d".repeat(64) },
      { watchedWithSound: false },
      { blockers: ["bad cut"] },
      { shots: [] },
      { shots: [review.shots[0], review.shots[0]] },
      { shots: [...review.shots].reverse() },
      { shots: review.shots.map((s) => ({ ...s, frame: 45 })) },
      { shots: review.shots.map((s) => ({ ...s, note: "ok" })) },
      { scores: { motion: 100 } },
      { score: 100 },
    ]) {
      expect(decide(proof, { ...review, ...update }).approved).toBe(false);
    }
    expect(decide({ ...proof, blockers: ["missing audio"] }, review).approved).toBe(false);
    const initial = fingerprint(offset, "abc", "ink");
    expect(fingerprint(offset, "abcd", "ink")).not.toBe(initial);
    expect(fingerprint(offset, "abc", "other")).not.toBe(initial);
    expect(fingerprint({ ...offset, fps: 60 }, "abc", "ink")).not.toBe(initial);
  });
  it("rejects invalid timings, copy and captions before a render", () => {
    const cut = CompositionSchema.parse(offset);
    expect(preflight(cut)).toEqual([]);
    for (let i = 0; i < cut.clips.length; i++) {
      for (const delta of [-1, 1]) {
        const other = structuredClone(cut);
        other.clips[i].from += delta;
        expect(preflight(other).length).toBeGreaterThan(0);
      }
    }
    cut.clips[1].id = cut.clips[0].id;
    cut.clips[1].props.phase = "typo";
    cut.narration!.captions = [
      { from: 1, to: 30, text: "Caption" },
      { from: 25, to: 361, text: "Next" },
    ];
    expect(preflight(cut)).toHaveLength(3);
  });
  it("applies the gate to reviewed workflow projects too", () => {
    expect(() => targetFor(DEMO_FILM)).toThrow();
    const film = { ...DEMO_FILM, reviewed: true };
    expect(targetFor(film).shots).toHaveLength(6);
    expect(() =>
      targetFor({
        ...film,
        story: { ...film.story, scenes: film.story.scenes.map((s) => ({ ...s, id: "collision" })) },
      }),
    ).toThrow();
  });
});
