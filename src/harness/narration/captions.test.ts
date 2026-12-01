import { describe, expect, it } from "vitest";
import { chunkWords, planNarration, type NarrationLine } from "./captions";

const line = (words: string[], dur: number): NarrationLine => ({
  wav: "x.wav",
  duration: dur,
  words: words.map((w, i) => ({ w, s: i * 0.4, e: i * 0.4 + 0.35 })),
});

describe("narration plan", () => {
  it("chunks at 3 words and at punctuation", () => {
    expect(chunkWords(line(["a", "b", "c", "d"], 2).words).map((c) => c.length)).toEqual([3, 1]);
    expect(chunkWords(line(["Stop.", "Now", "go"], 2).words).map((c) => c.length)).toEqual([1, 2]);
  });
  it("sizes scenes from speech length and lays them end to end", () => {
    const p = planNarration([line(["one", "two", "three", "four", "five"], 2.0), line(["six"], 0.5)], 30);
    expect(p.durations).toEqual([75, 60]); // 2.5 s and the 2 s minimum
    expect(p.starts).toEqual([0, 75]);
    expect(p.totalFrames).toBe(135);
  });
  it("offsets captions by the scene start and never overlaps within a line", () => {
    const p = planNarration([line(["a", "b", "c", "d"], 1.6), line(["e", "f"], 0.8)], 30);
    const second = p.captions.filter((c) => c.from >= p.starts[1]);
    expect(second[0].from).toBe(p.starts[1]);
    for (let i = 1; i < p.captions.length; i++) expect(p.captions[i].from).toBeGreaterThanOrEqual(p.captions[i - 1].to - 3);
  });
});
