"use client";
import { useState } from "react";
import { toast } from "sonner";
import { saveBrandKit } from "@/app/studio/[projectId]/actions";
import { BrandKitSchema, type BrandKit } from "@/harness/brand/schema";

async function prepareReference(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12_000_000) {
    throw new Error("Choose a JPEG, PNG or WebP image under 12 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image preview unavailable.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return {
      filename: file.name.slice(0, 110) + ".jpg",
      data: canvas.toDataURL("image/jpeg", 0.67),
    };
  } finally {
    bitmap.close();
  }
}

export function BrandDirection({ projectId, initial, onSaved }: { onSaved: (kit: BrandKit) => void; projectId: string; initial: BrandKit }) {
  const [kit, setKit] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <details className="brand-direction">
      <summary>Brand &amp; references</summary>
      <fieldset disabled={busy}>
        <label>
          Art direction
          <textarea
            rows={3}
            maxLength={2400}
            value={kit.direction}
            placeholder="Audience, brand voice, colors and visual constraints"
            onChange={(e) => setKit({ ...kit, direction: e.target.value })}
          />
        </label>
        <div className="brand-swatches">
          {kit.references.map((ref, index) => (
            <button
              type="button"
              key={index}
              title={`Remove ${ref.filename}`}
              onClick={() =>
                setKit({ ...kit, references: kit.references.filter((_, i) => i !== index) })
              }
            >
              {/* The JPEG preview is already resized in the browser. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ref.data} alt={`Remove ${ref.filename}`} />
              <span aria-hidden>×</span>
            </button>
          ))}
        </div>
        <label>
          Reference images · up to 3
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={kit.references.length >= 3}
            onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = "";
              if (files.length + kit.references.length > 3) {
                toast.error("Choose up to three references.");
                return;
              }
              setBusy(true);
              try {
                const references = [
                  ...kit.references,
                  ...(await Promise.all(files.map(prepareReference))),
                ];
                const next = { ...kit, references };
                if (!BrandKitSchema.safeParse(next).success)
                  throw new Error("Image is too detailed. Try a smaller crop.");
                setKit(next);
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not read image.");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <small>Saved references travel with your director file. Web API requests send them to your configured model.</small>
        <button
          type="button"
          className="studio-send"
          disabled={kit === saved}
          onClick={async () => {
            setBusy(true);
            try {
              await saveBrandKit(projectId, kit);
              setSaved(kit);
                onSaved(kit);
              toast.success("Art direction saved.");
            } catch {
              toast.error("Could not save art direction.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {kit === saved ? "Saved" : "Save direction"}
        </button>
      </fieldset>
    </details>
  );
}
