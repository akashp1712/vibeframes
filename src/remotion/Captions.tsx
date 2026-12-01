import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

/** Word-chunk captions in the lower third (inside the Shorts/Reels safe zone). */
export const Captions: React.FC<{ captions: { text: string; from: number; to: number }[] }> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { height, width } = useVideoConfig();
  const vertical = height > width;
  const cur = captions.find((c) => frame >= c.from && frame < c.to);
  if (!cur) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: vertical ? height * 0.24 : height * 0.1 }}>
      <div
        style={{
          maxWidth: "88%",
          padding: "14px 30px",
          borderRadius: 18,
          background: "rgba(4,7,14,0.82)",
          color: "#fff",
          fontFamily: "Helvetica, Arial, sans-serif",
          fontWeight: 800,
          fontSize: vertical ? 64 : 52,
          lineHeight: 1.15,
          textAlign: "center",
          textTransform: "uppercase",
          letterSpacing: "0.01em",
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
};
