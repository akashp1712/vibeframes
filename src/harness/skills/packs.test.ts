import { describe, expect, it } from "vitest";
import { loadSkillPacks, packsByRole, renderPackIndex } from "./packs";

describe("skill packs registry", () => {
  it("loads the shipped registry with pinned commits and allowed licences", () => {
    const packs = loadSkillPacks();
    expect(packs.map((p) => p.id)).toContain("ffmpeg-skill");
    for (const p of packs) expect(p.commit).toMatch(/^[0-9a-f]{40}$/);
  });
  it("finds the post-production pack", () => {
    expect(packsByRole("post-production").map((p) => p.id)).toEqual(["ffmpeg-skill"]);
  });
  it("refuses a licence that is not on the allow list", () => {
    const bad = { version: 1, packs: [{ id: "x", repo: "a/b", commit: "a".repeat(40), licence: "AGPL-3.0", role: "format", use: "u", needs: [], entry: "README.md" }] };
    expect(() => loadSkillPacks(bad)).toThrow(/allow list/);
  });
  it("refuses an unpinned commit", () => {
    const bad = { version: 1, packs: [{ id: "x", repo: "a/b", commit: "main", licence: "MIT", role: "format", use: "u", needs: [], entry: "README.md" }] };
    expect(() => loadSkillPacks(bad)).toThrow();
  });
  it("renders one line per pack", () => {
    expect(renderPackIndex().split("\n")).toHaveLength(loadSkillPacks().length);
  });
});
