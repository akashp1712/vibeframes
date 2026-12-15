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

it("keeps the same cut points and film duration when a transition changes pace", () => {
  const { clips } = CompositionSchema.parse(offset);
  for (const [pace, amount] of [
    ["quick", 6],
    ["standard", 12],
    ["gradual", 21],
  ] as const) {
    clips[1].props = { ...clips[1].props, transition: "push", transitionPace: pace };
    const plan = editPlan(clips, 30);
    expect(plan[1].incoming).toBe(amount);
    expect(plan[0].duration - plan[1].incoming).toBe(clips[1].from);
    expect(plan.reduce((sum, s) => sum + s.duration - s.incoming, 0)).toBe(360);
  }
  clips[1].durationInFrames = 12;
  expect(editPlan(clips, 30)[1].incoming).toBe(6);
});
