"use server";

import { redirect } from "next/navigation";
import { generateProjectId } from "@/lib/project-id";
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
