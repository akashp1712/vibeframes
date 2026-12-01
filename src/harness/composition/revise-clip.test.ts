import { describe, expect, it } from "vitest";
import { addClip, createEmptyComposition, reviseClip } from "./mutations";

describe("targeted direction", () => {
  const shot = { block: "OpticalStudy" as const, from: 0, durationInFrames: 120, props: { pattern: "dots", heading: "Before" } };
  const first = addClip(createEmptyComposition(), shot);
  const film = addClip(first, { ...shot, from: 120 });
  it("preserves timing, the other shot and unspecified art direction", () => {
    const revised = reviseClip(film, film.clips[0].id, { heading: "After" });
    expect(revised.clips[1]).toBe(film.clips[1]);
    expect(revised.clips[0]).toEqual({ ...film.clips[0], props: { pattern: "dots", heading: "After" } });
    expect(film.clips[0].props.heading).toBe("Before");
  });
  it("rejects a stale shot ID", () => expect(() => reviseClip(film, "gone", {})).toThrow("Unknown clip"));
});
