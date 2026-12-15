import { z } from "zod";

/**
 * A clip = one Remotion block placed on the timeline.
 * `block` names a React component in src/remotion/blocks.
 * `props` are that block's props (title, bullets, cta, …).
 */
export const ClipSchema = z.object({
  id: z.string(),
  block: z.enum([
    "Offset",
    "Footage",
    "ShutterStudy",
    "OpticalStudy",
    "KineticTitle",
    "BulletReveal",
    "StatReveal",
    "BarChart",
    "CodeReveal",
    "FlowDiagram",
    "SplitCompare",
    "BigQuote",
    "DeviceMockup",
    "AudioPulse",
    "LogoOutro",
    "LowerThird",
    "WipeReveal",
    "ProgressTrack",
  ]),
  from: z.number().int().min(0), // start frame
  durationInFrames: z.number().int().min(1),
  props: z.record(z.string(), z.any()).default({}),
});
export type Clip = z.infer<typeof ClipSchema>;

/**
 * The whole video, as data. This is the agent↔renderer contract:
 * the agent builds it up via the add-clip tool; Remotion renders it.
 */
export const DeliverySchema = z.object({
  platform: z.enum(["shorts", "reels", "tiktok"]),
});
export type Delivery = z.infer<typeof DeliverySchema>;

/** Voice-over: an audio file under public/ plus word-chunk captions (frames). Built by scripts/make-narrated-short.mjs. */
export const NarrationSchema = z.object({
  audio: z.string(),
  captions: z.array(z.object({ text: z.string(), from: z.number().int(), to: z.number().int() })),
});
export type Narration = z.infer<typeof NarrationSchema>;

export const CompositionSchema = z.object({
  fps: z.number().int().default(30),
  width: z.number().int().default(1920),
  height: z.number().int().default(1080),
  clips: z.array(ClipSchema).default([]),
  /** Set by the set-delivery tool: where the video will be published. Drives frame size and post-production. */
  delivery: DeliverySchema.optional(),
  narration: NarrationSchema.optional(),
});
export type Composition = z.infer<typeof CompositionSchema>;
