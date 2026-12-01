import { AbsoluteFill, OffthreadVideo, staticFile, useVideoConfig } from "remotion";

/** Only assets prepared by the local footage importer can be referenced here. */
export function Footage({
  asset,
  heading,
  muted = false,
}: {
  asset?: string;
  heading?: string;
  muted?: boolean;
}) {
  const { width, height } = useVideoConfig();
  if (!asset || !/^[a-f0-9]{64}\.mp4$/.test(asset))
    throw new Error("Import the source recording before adding a footage shot.");
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <OffthreadVideo
        src={staticFile("imports/" + asset)}
        muted={muted}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
      {heading && (
        <div
          style={{
            position: "absolute",
            bottom: "9%",
            left: "6%",
            right: "6%",
            fontSize: Math.min(width, height) * 0.065,
            fontFamily: "sans-serif",
            fontWeight: 700,
            color: "white",
            textShadow: "0 2px 12px #000",
          }}
        >
          {heading}
        </div>
      )}
    </AbsoluteFill>
  );
}
