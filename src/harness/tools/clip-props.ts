import { z } from "zod";

export const ClipPropsSchema = z.object({
  transition: z.enum(["cut","dissolve","push"]).optional().describe("Incoming edit. Default to a cut. Use a dissolve for a time change or push for spatial continuity. Footage always cuts."),
  phase: z.enum(["fan", "detail", "orbit", "signature"]).optional().describe("Offset: lens and arrangement of the plates."),
  asset: z.string().regex(/^[a-f0-9]{64}\.mp4$/).optional().describe("Existing imported footage filename. Reuse the filename from get-composition."),
  muted: z.boolean().optional().describe("Mute the source audio in a Footage shot."),
  accent: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .describe("Exact six-digit brand accent, including the second ink in OpticalStudy."),
  shot: z.enum(["camera","mechanism","drag","freeze","contact"]).optional().describe("ShutterStudy shot and camera movement."),
  pattern: z.enum(["rings", "lines", "dots"]).optional().describe("OpticalStudy screen geometry."),
  ink: z.enum(["vermilion", "cobalt", "lichen"]).optional().describe("OpticalStudy second ink."),
  eyebrow: z.string().optional().describe("KineticTitle: small label above the words."),
  words: z
    .array(z.string())
    .optional()
    .describe("KineticTitle: 2–4 words that animate in one at a time, e.g. ['Ship','faster']."),
  heading: z.string().optional().describe("BulletReveal/WipeReveal/ProgressTrack: headline."),
  bullets: z
    .array(z.string())
    .optional()
    .describe("BulletReveal: 2–4 short bullet strings (≤5 words each)."),
  value: z
    .number()
    .optional()
    .describe("StatReveal: number to count up to; ProgressTrack: target percent (0–100)."),
  suffix: z.string().optional().describe("StatReveal: unit after the number, e.g. '%', 'x', 'ms'."),
  label: z
    .string()
    .optional()
    .describe("StatReveal/BarChart/BulletReveal/LowerThird/WipeReveal/ProgressTrack: caption."),
  bars: z
    .array(z.object({ label: z.string(), value: z.number() }))
    .optional()
    .describe(
      "BarChart: 2–5 { label, value } pairs to compare, e.g. [{label:'Us',value:40},{label:'Them',value:12}].",
    ),
  filename: z.string().optional().describe("CodeReveal: the file name shown in the window chrome."),
  lines: z
    .array(z.string())
    .optional()
    .describe("CodeReveal: lines of code to type out (keep short, ≤6 lines)."),
  nodes: z
    .array(z.string())
    .optional()
    .describe(
      "FlowDiagram: 2–5 short node labels in flow order, e.g. ['Prompt','Agent','Render'].",
    ),
  leftLabel: z.string().optional().describe("SplitCompare: left panel label, e.g. 'Before'."),
  leftValue: z.string().optional().describe("SplitCompare: left panel big value, e.g. '2 days'."),
  rightLabel: z.string().optional().describe("SplitCompare: right panel label, e.g. 'After'."),
  rightValue: z
    .string()
    .optional()
    .describe("SplitCompare: right panel big value (the winner), e.g. '2 min'."),
  quote: z.string().optional().describe("BigQuote: the quote text (one punchy sentence)."),
  author: z.string().optional().describe("BigQuote: who said it."),
  url: z.string().optional().describe("DeviceMockup: the browser URL bar text, e.g. 'nova.dev'."),
  screenTitle: z
    .string()
    .optional()
    .describe("DeviceMockup: big headline shown on the product screen."),
  screenSub: z.string().optional().describe("DeviceMockup: subtitle under the screen headline."),
  title: z.string().optional().describe("LogoOutro/LowerThird: brand or card title."),
  tagline: z.string().optional().describe("LogoOutro: short line under the title / CTA."),
});
