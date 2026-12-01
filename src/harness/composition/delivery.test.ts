import { describe, expect, it } from "vitest";
import { CompositionSchema } from "./schema";
import { createEmptyComposition, setDelivery } from "./mutations";

describe("delivery", () => {
  it("switches to vertical and records the platform", () => {
    const c = setDelivery(createEmptyComposition(), { platform: "reels" });
    expect([c.width, c.height, c.delivery?.platform]).toEqual([1080, 1920, "reels"]);
    expect(CompositionSchema.parse(c).delivery?.platform).toBe("reels");
  });
  it("old compositions without delivery still parse", () => {
    expect(CompositionSchema.parse({ clips: [] }).delivery).toBeUndefined();
  });
  it("rejects an unknown platform", () => {
    expect(() => CompositionSchema.parse({ clips: [], delivery: { platform: "vine" } })).toThrow();
  });
});
