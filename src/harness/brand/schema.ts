import { z } from "zod";

export const BrandKitSchema = z.object({
  direction: z.string().max(2400),
  references: z
    .array(
      z.object({
        filename: z.string().min(1).max(120),
        data: z
          .string()
          .max(270_000)
          .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/),
      }),
    )
    .max(3),
});
export type BrandKit = z.infer<typeof BrandKitSchema>;
export const emptyKit: BrandKit = { direction: "", references: [] };

export function directedMessage(content: string, kit: BrandKit) {
  return {
    content: kit.direction
      ? `Project art direction:\n${kit.direction}\n\nCurrent direction:\n${content}`
      : content,
    files: kit.references.map((ref) => ({ ...ref, mediaType: "image/jpeg" })),
  };
}
