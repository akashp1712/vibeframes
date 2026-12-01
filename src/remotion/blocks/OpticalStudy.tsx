import { useId } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

type Pattern = "rings" | "lines" | "dots";
type Props = {
  pattern?: Pattern;
  heading?: string;
  label?: string;
  eyebrow?: string;
  ink?: "vermilion" | "cobalt" | "lichen";
  accent?: string;
  total: number;
};

const inks = { vermilion: "#da422a", cobalt: "#254db8", lichen: "#738139" };
const charcoal = "#25251e";
const paper = "#f5eddb";
const rings = Array.from({ length: 30 }, (_, i) => (
  <circle key={i} r={(i + 1) * 4} fill="none" stroke="currentColor" strokeWidth="1.95" />
));

/** A pair of printed screens. Interference comes from overlapping the actual marks. */
export function OpticalStudy({
  pattern = "rings",
  heading = "The third pattern.",
  eyebrow = "Optical studies",
  label = "Two printed layers in motion.",
  ink = "vermilion",
  accent,
  total,
}: Props) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const uid = useId().replace(/:/g, "");
  const phase = Math.min(1, frame / Math.max(1, total - 1));
  const sweep = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const offset = pattern === "rings" ? 3 + 42 * sweep : 9;
  const angle = 2 + 18 * sweep;
  const color = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : (inks[ink] ?? inks.vermilion);

  const plate = (layer: number) => {
    const id = uid + layer;
    const shift = layer ? offset : -offset;
    return (
      <g
        color={layer ? color : charcoal}
        transform={`translate(${shift} 0) rotate(${layer ? angle : 0})`}
        style={{ mixBlendMode: layer ? "multiply" : "normal" }}
      >
        {pattern === "rings" ? (
          rings
        ) : (
          <>
            <defs>
              <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
                {pattern === "dots" ? (
                  <circle cx="3" cy="3" r="1.9" fill="currentColor" />
                ) : (
                  <rect width="2.7" height="6" fill="currentColor" />
                )}
              </pattern>
            </defs>
            <circle r="120" fill={`url(#${id})`} />
          </>
        )}
      </g>
    );
  };
  const size = Math.min(width * (portrait ? 0.95 : 0.55), height * (portrait ? 0.45 : 0.87));
  const unit = Math.min(width, height) / 1000;
  return (
    <AbsoluteFill
      style={{
        background: paper,
        color: charcoal,
        overflow: "hidden",
        fontFamily: "Georgia, serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "8%",
          right: "8%",
          top: "8%",
          borderTop: `${2 * unit}px solid`,
          paddingTop: 14 * unit,
          font: `bold ${23 * unit}px monospace`,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          position: "absolute",
          left: "8%",
          top: portrait ? "17%" : "29%",
          width: portrait ? "85%" : "40%",
          fontSize: (portrait ? 107 : 99) * unit,
          lineHeight: 0.98,
          letterSpacing: "-0.062em",
          textWrap: "balance",
        }}
      >
        {heading}
      </div>
      <svg
        width={size}
        height={size}
        viewBox="-180 -180 360 360"
        aria-hidden
        style={{
          position: "absolute",
          left: portrait ? "50%" : "71%",
          top: portrait ? "56%" : "52%",
          transform: "translate(-50%, -50%)",
        }}
      >
        <g fill="none" stroke="#c9bfa9" strokeWidth=".55">
          <circle r="154" strokeDasharray="1 4" />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0 -164v9m-3 -5h6" />
          ))}
        </g>
        {plate(0)}
        {plate(1)}
      </svg>
      <div
        style={{
          position: "absolute",
          left: "8%",
          right: portrait ? "10%" : "59%",
          bottom: portrait ? "13%" : "15%",
          borderTop: `${2 * unit}px solid`,
          paddingTop: 16 * unit,
          font: `${32 * unit}px/1.24 sans-serif`,
          textWrap: "balance",
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
}
