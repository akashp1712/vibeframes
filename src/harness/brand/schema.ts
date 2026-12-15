import { z } from "zod";

export const StudioInfoSchema = z.object({
  title: z.string().max(64),
  brand: z.string().max(24),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  voice: z.string().max(160),
  avoid: z.string().max(320),
  brief: z.string().max(1500),
  audience: z.string().max(200),
  cta: z.string().max(120),
});
export type StudioInfo = z.infer<typeof StudioInfoSchema>;
export const BrandKitSchema = z.object({
  studio: StudioInfoSchema.optional(),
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
