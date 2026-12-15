import { z } from "zod";
import offset from "../../examples/offset.json";
import shutter from "../../examples/shutter.json";
import registration from "../../examples/registration.json";
import { CompositionSchema, type Clip, type Composition } from "./composition/schema";
import { reviseClip } from "./composition/mutations";
import { type BrandKit, type StudioInfo } from "./brand/schema";
import { preflight } from "../quality/policy";

export type Project = { cut: Composition; kit: BrandKit & { studio: StudioInfo } };
export const studies = {
  Offset: CompositionSchema.parse(offset),
  Shutter: CompositionSchema.parse(shutter),
  Registration: CompositionSchema.parse(registration),
};
export const pigments = {
  Vermilion: "#ff4316",
  Cobalt: "#264fe5",
  Forest: "#177659",
  Ochre: "#c58b19",
  Plum: "#753667",
  Graphite: "#303235",
};
export const providers = ["OpenAI", "Anthropic", "Gemini", "Grok"] as const;
export const Connection = z.object({
  provider: z.enum(providers),
  model: z
    .string()
    .trim()
    .regex(/^[\w.:-]{1,100}$/),
  fast: z
    .string()
    .trim()
    .regex(/^[\w.:-]{0,100}$/),
  key: z.string().trim().max(512),
});
export type Model = z.infer<typeof Connection>;
export const modelFor = (m: Model, id?: string, review = false) =>
  id && !review && m.fast ? m.fast : m.model;
export const heading = (s: Clip): string =>
  s.props.heading ??
  s.props.title ??
  (s.block === "ShutterStudy"
    ? (
        {
          camera: "Shutter.",
          mechanism: "OPEN",
          drag: "Drag time.",
          freeze: "Stop time.",
          contact: "Different time.",
        } as Record<string, string>
      )[s.props.shot]
    : undefined) ??
  s.block;
export const editable = (s: Clip) => ["Offset", "OpticalStudy", "ShutterStudy"].includes(s.block);
export const pad = (n: number) => String(n).padStart(2, "0");
export const format = (c: Composition) =>
  c.width === c.height ? "1:1" : c.width > c.height ? "16:9" : "9:16";
export function reframe(c: Composition, f: string): Composition {
  return {
    ...c,
    width: f === "16:9" ? 1920 : 1080,
    height: f === "9:16" ? 1920 : 1080,
    delivery: f === "9:16" ? c.delivery : undefined,
  };
}
export function project(c: Composition, kit: BrandKit): Project {
  const cut = c.clips.length ? c : studies.Offset;
  const first = cut.clips[0];
  const title =
    (
      { Offset: "Offset", ShutterStudy: "Shutter", OpticalStudy: "Registration" } as Record<
        string,
        string
      >
    )[first.block] || "Untitled film";
  return {
    cut,
    kit: {
      ...kit,
      studio: kit.studio ?? {
        title,
        brand: first.props.brand ?? "",
        color: first.props.accent ?? pigments.Vermilion,
        brief: "",
        audience: "",
        cta: "",
        avoid: "",
        voice: "",
      },
    },
  };
}
export function sequence(c: Composition, clips: Clip[]) {
  let at = 0;
  return {
    ...c,
    clips: clips.map((s) => {
      const from = at;
      at += s.durationInFrames;
      return { ...s, from };
    }),
  };
}
export function trim(c: Composition, index: number, frame: number) {
  const a = c.clips[index],
    b = c.clips[index + 1];
  const min = Math.ceil(c.fps / 2);
  if (!a || !b || a.durationInFrames + b.durationInFrames < 2 * min) return c;
  const end = b.from + b.durationInFrames;
  const at = Math.max(a.from + min, Math.min(Math.round(frame), end - min));
  return sequence(
    c,
    c.clips.map((s) =>
      s === a
        ? { ...s, durationInFrames: at - a.from }
        : s === b
          ? { ...s, durationInFrames: end - at }
          : s,
    ),
  );
}
export function move(c: Composition, index: number, to: number) {
  if (index === to || !c.clips[index] || !c.clips[to]) return c;
  const clips = c.clips.slice();
  clips.splice(to, 0, ...clips.splice(index, 1));
  return sequence(c, clips);
}
export function branded(c: Composition, info: StudioInfo): Composition {
  return {
    ...c,
    clips: c.clips.map((s) =>
      s.block === "Offset"
        ? { ...s, props: { ...s.props, brand: info.brand, accent: info.color } }
        : s.block === "OpticalStudy"
          ? {
              ...s,
              props: { ...s.props, accent: info.color, eyebrow: info.brand || s.props.eyebrow },
            }
          : s,
    ),
  };
}
export const exampleInfo: StudioInfo = {
  title: "Evercall · After hours",
  brand: "Evercall",
  color: pigments.Cobalt,
  voice: "Quiet, direct, reassuring",
  brief: "2:13 AM.\nA call comes in.\nWe pick up.\nEvercall",
  audience: "Plumbers working after hours",
  cta: "Try Evercall",
  avoid: "No claims about conversion or revenue",
};
export function storyboard(c: Composition, info: StudioInfo) {
  const lines = info.brief
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  if (lines.length !== 4 || lines.some((x) => x.length > 24))
    throw Error(
      "Write four lines of up to 24 characters each for a local cut, or connect a model to interpret your brief.",
    );
  const cut = branded(reframe(studies.Offset, format(c)), info);
  return {
    ...cut,
    clips: cut.clips.map((s, i) => ({ ...s, props: { ...s.props, heading: lines[i] } })),
  };
}
const Change = z
  .object({
    id: z.string().min(1).max(100),
    heading: z.string().trim().min(1).max(40).optional(),
    accent: z
      .string()
      .regex(/^#[a-f0-9]{6}$/i)
      .optional(),
    transition: z.enum(["cut", "dissolve", "push"]).optional(),
    scale: z.number().min(0.65).max(1.25).optional(),
    brandScale: z.number().min(0.65).max(1.5).optional(),
    phase: z.enum(["fan", "detail", "orbit", "signature"]).optional(),
  })
  .strict();
export const Proposal = z
  .object({ reason: z.string().trim().min(1).max(500), changes: z.array(Change).min(1).max(24) })
  .strict();
export function applyProposal(c: Composition, data: unknown, id?: string) {
  const { changes } = Proposal.parse(data);
  const seen = new Set<string>();
  let edited = c;
  for (const { id: target, ...props } of changes) {
    const s = c.clips.find((shot) => shot.id === target);
    if (!s || !editable(s) || seen.has(target) || (id && target !== id))
      throw Error("The proposal exceeded the selected scope.");
    if (
      !Object.keys(props).length ||
      (s.block !== "Offset" && (props.phase || props.scale || props.brandScale)) ||
      (s.block === "ShutterStudy" && props.accent) ||
      (s.from === 0 && props.transition)
    )
      throw Error("Unsupported edit for this shot.");
    seen.add(target);
    edited = reviseClip(edited, target, props);
  }
  const issues = preflight(edited);
  if (issues.length) throw Error(issues[0]);
  return edited;
}
export function localEdit(c: Composition, note: string, id?: string) {
  const q = note.trim().replace(/[.!]$/, "");
  const title = q.match(
    /^(?:set|replace|change|rename) (?:the )?(?:heading|title|headline|text)(?: to)? ["“](.+)["”]$/i,
  );
  const color = q.match(
    /^(?:(?:set|make|use|apply|change) )?(?:(?:the )?(?:ink|accent|it|color) (?:to )?)?(#[0-9a-f]{6}|vermilion|cobalt|forest|ochre|plum|graphite)(?: ink)?$/i,
  )?.[1];
  const size = q.match(/^make (?:the )?(?:text|type|heading|title) (smaller|larger)$/i);
  const logo = q.match(/^make (?:the )?(?:wordmark|logo) (smaller|larger)$/i);
  const transition = q.match(/^(?:use|apply) (?:a )?(push|cut|dissolve)s?$/i);
  if (!title && !color && !size && !transition && !logo) return;
  const clips = c.clips.filter(
    (s) =>
      (!id || s.id === id) && (!transition || s.from > 0) && (!logo || s.props.phase !== "detail"),
  );
  if (logo && !clips.length) throw Error("There is no wordmark in this shot.");
  if (!clips.length) throw Error("Choose a shot after the opening for a transition.");
  if (title && clips.length !== 1) throw Error("Choose one shot to change its title.");
  const changes = clips.map((s) => ({
    id: s.id,
    ...(title
      ? { heading: title[1] }
      : color
        ? {
            accent:
              Object.entries(pigments).find(
                ([key]) => key.toLowerCase() === color.toLowerCase(),
              )?.[1] ?? color,
          }
        : logo
          ? {
              brandScale: Math.min(
                1.5,
                Math.max(
                  0.65,
                  Math.round(
                    ((s.props.brandScale ?? 1) +
                      (logo[1].toLowerCase() === "smaller" ? -0.15 : 0.15)) *
                      100,
                  ) / 100,
                ),
              ),
            }
          : size
            ? {
                scale: Math.min(
                  1.25,
                  Math.max(
                    0.65,
                    Math.round(
                      ((s.props.scale ?? 1) + (size[1].toLowerCase() === "smaller" ? -0.1 : 0.1)) *
                        100,
                    ) / 100,
                  ),
                ),
              }
            : { transition: transition![1].toLowerCase() }),
  }));
  return applyProposal(c, { reason: q, changes }, id);
}
export function compilePrompt(p: Project, note: string, id?: string) {
  const { cut, kit } = p;
  const { brand, voice, avoid, color, brief, audience, cta } = kit.studio;
  const shots = cut.clips
    .filter((s) => !id || s.id === id)
    .map((s) => ({
      id: s.id,
      block: s.block,
      frames: s.durationInFrames,
      heading: heading(s),
      phase: s.props.phase,
      accent: s.props.accent,
      scale: s.props.scale,
      brandScale: s.props.brandScale,
      transition: s.from ? (s.props.transition ?? "cut") : undefined,
    }));
  if (!shots.length) throw Error("Select a shot in this cut.");
  return [
    "Direct a " +
      format(cut) +
      " film at " +
      cut.fps +
      " fps. Preserve timing and audio. Propose only the necessary changes to the listed shots.",
    JSON.stringify(
      { brand, voice, color, avoid, direction: kit.direction, brief, audience, cta, shots },
      (_, v) => (v === "" ? undefined : v),
      2,
    ),
    "Edit request\n" + note.trim(),
  ].join("\n\n");
}

export function freshBoard(p: Project) {
  return branded(reframe(studies.Offset, format(p.cut)), p.kit.studio);
}
