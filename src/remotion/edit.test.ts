import { expect, it } from "vitest";
import { CompositionSchema } from "../harness/composition/schema";
import { editPlan } from "./edit";
import offset from "../../examples/offset.json";

it("holds every edit point and the final duration across short or adjacent transitions", () => {
  const { clips } = CompositionSchema.parse(offset);
  expect(editPlan(clips, 30).every((e) => e.incoming === 0)).toBe(true);
  let end = 0;
  for (const [i, c] of clips.entries()) {
    c.props.transition = i % 2 ? "dissolve" : "push";
    c.durationInFrames = [90, 15, 1, 120][i];
    c.from = end;
    end += c.durationInFrames;
  }
  let n = 0;
  const plan = editPlan(clips, 30);
  for (const [i, e] of plan.entries()) {
    n -= e.incoming;
    expect(n).toBe(clips[i].from);
    n += e.duration;
  }
  expect(n).toBe(end);
  expect(plan.map((e) => e.incoming)).toEqual([0, 7, 0, 0]);
  clips[0].block = "Footage";
  expect(editPlan(clips, 30)[1].incoming).toBe(0);
});
