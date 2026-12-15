"use server";

import { redirect } from "next/navigation";
import { generateProjectId } from "@/lib/project-id";
import { reviseClip } from "@/harness/composition/mutations";
import { setComposition } from "@/harness/composition/store";
import { CompositionSchema } from "@/harness/composition/schema";
import { z } from "zod";
import offset from "../../../../examples/offset.json";
import shutter from "../../../../examples/shutter.json";
import { persistBrandKit } from "@/harness/brand/store";
import type { BrandKit } from "@/harness/brand/schema";

export async function saveBrandKit(projectId: string, kit: BrandKit) {
  persistBrandKit(projectId, kit);
}

export async function screenShutter() {
  const id = generateProjectId();
  setComposition(id, CompositionSchema.parse(shutter));
  redirect("/studio/" + id);
}

export async function remixShutter(form: FormData) {
  const value = form.get("heading");
  if (typeof value !== "string" || !value.trim() || value.trim().length > 40) {
    throw new Error("Enter an opening title of 1–40 characters.");
  }
  const id = generateProjectId();
  const cut = reviseClip(CompositionSchema.parse(shutter), "shutter-camera", {
    heading: value.trim(),
  });
  setComposition(id, cut);
  redirect("/studio/" + id);
}

export async function openOffset(form: FormData) {
  const titles = z
    .array(z.string().max(24))
    .length(4)
    .parse(JSON.parse(String(form.get("titles"))));
  const accent = z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .parse(form.get("ink"));
  const format = z.enum(["16:9", "9:16", "1:1"]).parse(form.get("format"));
  const id = generateProjectId();
  const composition = CompositionSchema.parse(offset);
  composition.width = format === "16:9" ? 1920 : 1080;
  composition.height = format === "9:16" ? 1920 : 1080;
  composition.clips.forEach((clip, i) => {
    clip.props = { ...clip.props, accent, heading: titles[i].trim() || clip.props.heading };
  });
  setComposition(id, composition);
  redirect("/studio/" + id);
}
