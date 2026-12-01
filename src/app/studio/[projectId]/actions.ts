"use server";

import { redirect } from "next/navigation";
import { generateProjectId } from "@/lib/project-id";
import { reviseClip } from "@/harness/composition/mutations";
import { setComposition } from "@/harness/composition/store";
import { CompositionSchema } from "@/harness/composition/schema";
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
