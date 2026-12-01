import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

/**
 * Two panels slide in from opposite edges and meet at a glowing divider —
 * classic before/after or "us vs them" comparison. The winning side (right)
 * carries the accent.
 */
export const SplitCompare: React.FC<{
  leftLabel?: string;
  leftValue?: string;
  rightLabel?: string;
  rightValue?: string;
  accent?: string;
  total?: number;
}> = ({
  leftLabel = "Before",
  leftValue = "",
  rightLabel = "After",
  rightValue = "",
  accent = "#e8894a",
  total = 110,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertical = height > width; // Shorts/Reels: stack the panels top and bottom

  const p = spring({ frame, fps, config: { damping: 200 } });
  const leftX = interpolate(p, [0, 1], [-120, 0]);
  const rightX = interpolate(p, [0, 1], [120, 0]);
  const move = (v: number) => (vertical ? `translateY(${v}px)` : `translateX(${v}px)`);
  const dividerH = interpolate(p, [0, 1], [0, 100]);
  const exit = interpolate(frame, [total - 16, total], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const Panel = (
    label: string,
    value: string,
    x: number,
    win: boolean,
  ) => (
    <div
      style={{
        flex: 1,
        width: "100%",
        opacity: p,
        transform: move(x),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        padding: vertical ? 30 : 60,
      }}
    >
      <div style={{ color: win ? accent : "#a5a09a", fontFamily: "monospace", fontSize: vertical ? 40 : 28, letterSpacing: "0.06em" }}>
        {label}
      </div>
      {value && (
        <div
          style={{
            color: win ? "#f7f3ec" : "#8c867d",
            fontSize: vertical ? (win ? 200 : 140) : win ? 128 : 92,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            textShadow: win ? `0 0 60px ${accent}55` : "none",
          }}
        >
          {value}
        </div>
      )}
    </div>
  );

  return (
    <AbsoluteFill style={{ flexDirection: vertical ? "column" : "row", alignItems: "center", paddingTop: vertical ? 160 : 0, paddingBottom: vertical ? 300 : 0, fontFamily: "Helvetica, Arial, sans-serif", opacity: exit }}>
      {Panel(leftLabel, leftValue, leftX, false)}
      <div style={{ ...(vertical ? { height: 2, width: `${dividerH * 0.8}%` } : { width: 2, height: `${dividerH}%` }), background: accent, boxShadow: `0 0 30px ${accent}` }} />
      {Panel(rightLabel, rightValue, rightX, true)}
    </AbsoluteFill>
  );
};
