/**
 * Skill packs: typed registry of third-party skill packs VibeFrames builds on.
 * Packs are referenced at a pinned commit and fetched on demand, never copied in.
 * Own design (a manifest per pack, a licence gate); no code from other engines.
 */
import { z } from "zod";
import registry from "../../../skill-packs/packs.json";

/** Licences we may reference or vendor without extra review. Anything else is refused. */
export const ALLOWED_LICENCES = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC"] as const;

export const SkillPackSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  commit: z.string().regex(/^[0-9a-f]{40}$/, "pin a full 40-char commit"),
  licence: z.string(),
  role: z.enum(["post-production", "scene-craft", "format", "index"]),
  use: z.string().min(1),
  needs: z.array(z.string()),
  entry: z.string().min(1),
});
export type SkillPack = z.infer<typeof SkillPackSchema>;

const RegistrySchema = z.object({ version: z.literal(1), packs: z.array(SkillPackSchema) }).passthrough();

export function loadSkillPacks(raw: unknown = registry): SkillPack[] {
  const packs = RegistrySchema.parse(raw).packs;
  const ids = new Set<string>();
  for (const p of packs) {
    if (ids.has(p.id)) throw new Error(`duplicate skill pack id: ${p.id}`);
    ids.add(p.id);
    if (!(ALLOWED_LICENCES as readonly string[]).includes(p.licence)) {
      throw new Error(`skill pack ${p.id}: licence ${p.licence} is not on the allow list; review before use`);
    }
  }
  return packs;
}

export function packsByRole(role: SkillPack["role"], packs = loadSkillPacks()): SkillPack[] {
  return packs.filter((p) => p.role === role);
}

/** One line per pack, for a future Director prompt section or a CLI listing. */
export function renderPackIndex(packs = loadSkillPacks()): string {
  return packs.map((p) => `- ${p.id} (${p.role}, ${p.licence}, ${p.repo}@${p.commit.slice(0, 7)}): ${p.use}`).join("\n");
}
