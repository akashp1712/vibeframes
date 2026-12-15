import { expect, it } from "vitest";
import { previewRange, matchFrame } from "./playback";
const shots = [
  { id: "a", from: 0, durationInFrames: 90 },
  { id: "b", from: 90, durationInFrames: 90 },
  { id: "c", from: 180, durationInFrames: 1 },
];

it("sets inclusive playback limits without reaching the next shot", () => {
  expect(previewRange(shots, 30, { kind: "shot", id: "b" })).toMatchObject({ start: 90, end: 179 });
  expect(previewRange(shots, 30, { kind: "cut", id: "b" })).toMatchObject({
    start: 72,
    end: 119,
    index: 1,
  });
  expect(previewRange(shots, 60, { kind: "cut", id: "b" })).toMatchObject({ start: 54, end: 149 });
  expect(previewRange(shots, 30, { kind: "cut", id: "c" })).toMatchObject({ start: 162, end: 180 });
  expect(previewRange(shots, 30, { kind: "cut", id: "a" })).toBeUndefined();
  expect(previewRange(shots, 30, { kind: "shot", id: "c" })).toBeUndefined();
  expect(previewRange(shots, 30, { kind: "shot", id: "removed" })).toBeUndefined();
});
it("compares the same frame or its equivalent after a trim", () => {
  expect(matchFrame(127, shots[1], shots[1])).toBe(127);
  expect(matchFrame(179, shots[1], shots[0])).toBe(89);
  expect(matchFrame(90, shots[1], shots[0])).toBe(0);
  expect(matchFrame(135, shots[1], { ...shots[0], durationInFrames: 45 })).toBe(22);
  expect(matchFrame(180, shots[2], shots[0])).toBe(0);
});
