import { ClipPropsSchema } from "./clip-props";
import { z } from "zod";
import { ClipSchema } from "../composition/schema";
import { createTool } from "@mastra/core/tools";
import { getComposition, setComposition } from "../composition/store";
import { addClip } from "../composition/mutations";

/**
 * The ONE tool the agent uses to build a video: append a clip to the
 * timeline. The agent calls it once per scene. The Zod schema IS the
 * agent's instruction manual — every field is documented for the model.
 */
export function createAddClipTool() {
  return createTool({
    id: "add-clip",
    description:
      "Append one clip (a scene) to the video timeline. Call once per scene, " +
      "in order. Frames are at 30fps (so 90 frames = 3 seconds). Each clip's " +
      "`from` should equal the previous clip's from + durationInFrames so scenes " +
      "play back-to-back.",
    inputSchema: z.object({
      block: ClipSchema.shape.block
        .describe(
          "Offset = sculptural motion ident. Use phase fan, detail, orbit or signature, a short heading and optional accent. Footage = play an existing locally imported recording by asset filename, with optional heading and mute. ShutterStudy = camera, shutter mechanism, exposure photographs and contact sheet. OpticalStudy = moving print layers that demonstrate moiré interference. KineticTitle = bold opener; words fly in one by one. " +
            "BulletReveal = a heading + 2–4 bullets as numbered cards. " +
            "StatReveal = one big number that counts up, with a label. " +
            "BarChart = animated bars for comparing 2–5 values (bars spring up). " +
            "CodeReveal = a code card that types itself out (for technical content). " +
            "FlowDiagram = 2–5 labelled nodes connected by drawing lines with a flowing pulse (pipelines / how-it-works / steps). " +
            "SplitCompare = two panels slide in for a before/after or 'us vs them' comparison. " +
            "BigQuote = a large pull-quote with an author (testimonials / punchy closer). " +
            "DeviceMockup = a browser window floating up showing a product screen (for app/product videos). " +
            "AudioPulse = a title over an equalizer that pulses to a music bed — use ONCE, as an energetic opener or closer. " +
            "LogoOutro = closing brand/CTA with a shine sweep. " +
            "LowerThird = compact identity or chapter caption. " +
            "WipeReveal = sliding accent panel reveals a punchy headline. " +
            "ProgressTrack = timeline-style progress bar for a milestone.",
        ),
      from: z.number().int().min(0).describe("Start frame. First clip is 0."),
      durationInFrames: z
        .number()
        .int()
        .min(15)
        .describe("Length in frames at 30fps. Typical scene = 60–120."),
      props: ClipPropsSchema.describe("Props for the chosen block. Only fill the ones that block uses."),
    }),
    execute: async (args, context) => {
      const projectId = context?.requestContext?.get("projectId") as string | undefined;
      if (!projectId) throw new Error("Missing projectId in request context");

      const comp = getComposition(projectId);
      const next = addClip(comp, {
        block: args.block,
        from: args.from,
        durationInFrames: args.durationInFrames,
        props: args.props,
      });
      setComposition(projectId, next);
      return {
        ok: true,
        clipCount: next.clips.length,
        composition: next, // the UI reads this off the SSE tool_end payload
      };
    },
  });
}
