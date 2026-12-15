import type { Clip } from "../harness/composition/schema";

export const transitionSeconds = { quick: 0.2, standard: 0.4, gradual: 0.7 } as const;

/** The incoming clip begins precisely on its mark. Extend only the outgoing image. */
export function editPlan(clips: Clip[], fps: number) {
  const overlaps = clips.map((clip, i) => {
    if (!i || clip.block === "Footage" || clips[i - 1].block === "Footage") return 0;
    if (!["dissolve", "push"].includes(clip.props.transition)) return 0;
    const pace: unknown = clip.props.transitionPace;
    const seconds = transitionSeconds[pace === "quick" || pace === "gradual" ? pace : "standard"];
    const frames = Math.min(
      Math.round(fps * seconds),
      Math.floor(clips[i - 1].durationInFrames / 2),
      Math.floor(clip.durationInFrames / 2),
    );
    return frames >= 2 ? frames : 0;
  });
  return clips.map((clip, i) => ({
    incoming: overlaps[i],
    duration: clip.durationInFrames + (overlaps[i + 1] ?? 0),
  }));
}
