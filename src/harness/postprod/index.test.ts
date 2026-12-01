import { describe, expect, it } from "vitest";
import { packError, planPostProduction, runPostProduction, type Exec } from "./index";

const base = { input: "in.mp4", outDir: "out", platform: "shorts" as const, packDir: "/nonexistent" };

describe("post-production plan", () => {
  it("plans export, loudness, check in order for shorts", () => {
    const steps = planPostProduction(base);
    expect(steps.map((s) => s.id)).toEqual(["export", "loudness", "check"]);
    expect(steps[0].args).toContain("shorts");
    expect(steps[1].args).toEqual(expect.arrayContaining(["-I", "-14", "--tp", "-1"]));
    expect(steps[2].args).toEqual(expect.arrayContaining(["--platform", "shorts"]));
  });
  it("chains the loudness step onto the exported file", () => {
    const [exp, loud] = planPostProduction(base);
    expect(loud.args[1]).toBe(exp.output);
  });
  it("reports a missing pack with the fix", async () => {
    const r = await runPostProduction(base);
    expect(r.ok).toBe(false);
    expect(r.note).toMatch(/skill-packs-sync/);
  });
  it("stops at the first failing step", async () => {
    const seen: string[] = [];
    const exec: Exec = async (_c, args) => {
      seen.push(String(args[0]));
      if (String(args[0]).endsWith("loudness.py")) throw new Error("boom");
      return { stdout: "{}", stderr: "" };
    };
    const r = await runPostProduction(base, exec, () => true);
    expect(r.ok).toBe(false);
    expect(r.steps.map((s) => s.id)).toEqual(["export", "loudness"]);
    expect(seen.some((a) => a.endsWith("check.py"))).toBe(false);
  });
  it("returns the final path when all steps pass", async () => {
    const r = await runPostProduction(base, async () => ({ stdout: "{}", stderr: "" }), () => true);
    expect(r.ok).toBe(true);
    expect(r.finalPath).toBe("out/final-shorts.mp4");
  });
  it("surfaces the pack's own error message", () => {
    expect(packError('{"status":"failed","error":{"message":"FFmpeg 4.4 is not supported\\nmore"}}')).toBe("FFmpeg 4.4 is not supported");
    expect(packError("not json")).toBeUndefined();
  });
});
