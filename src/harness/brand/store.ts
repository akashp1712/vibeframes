import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isValidProjectId } from "../../lib/project-id";
import { BrandKitSchema, emptyKit, type BrandKit } from "./schema";

function directory() {
  return join(process.env.VIBEFRAMES_DATA_DIR?.trim() || ".data/compositions", "brand");
}
function filename(id: string) {
  if (!isValidProjectId(id)) throw new Error("Invalid project ID");
  return join(directory(), id + ".json");
}
export function loadBrandKit(id: string): BrandKit {
  try {
    return BrandKitSchema.parse(JSON.parse(readFileSync(filename(id), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyKit;
    throw error;
  }
}
export function persistBrandKit(id: string, input: BrandKit) {
  const target = filename(id);
  const kit = BrandKitSchema.parse(input);
  mkdirSync(directory(), { recursive: true });
  const temporary = target + "." + randomUUID();
  writeFileSync(temporary, JSON.stringify(kit), { mode: 0o600 });
  renameSync(temporary, target);
}
