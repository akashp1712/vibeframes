import { PALETTES, type Palette } from "@/remotion/palettes";

/**
 * Palette swatches in the topbar. Selecting one recolors the video instantly —
 * it only changes the `palette` prop the Player reads, so the preview
 * re-renders statically with no agent call.
 */
export function PalettePicker({
  value,
  originalInk,
  onChange,
}: {
  value: Palette;
  originalInk?: string;
  onChange: (p: Palette) => void;
}) {
  return (
    <div className="studio-palette" role="group" aria-label="Color palette">
      {PALETTES.map((p) => (
        <button
          key={p.id}
          className="studio-swatch"
          data-active={p.id === value.id}
          title={originalInk && p.id === "ember" ? "Original ink" : p.label}
          aria-label={originalInk && p.id === "ember" ? "Original ink" : p.label}
          onClick={() => onChange(p)}
          style={{ background: originalInk && p.id === "ember" ? originalInk : p.accent }}
        />
      ))}
    </div>
  );
}
