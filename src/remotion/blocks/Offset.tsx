import { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFilmFont } from "../../features/films/font";
import { usePalette } from "../palette-context";
import { drawOffset } from "./offset-geometry";

export type OffsetShot = "fan" | "detail" | "orbit" | "signature";
type Props = {
  brand?: string;
  brandScale?: number;
  scale?: number;
  phase?: OffsetShot;
  heading?: string;
  accent?: string;
  total: number;
};

/** A photographic plate changes scale across four lenses. All transforms use local film time. */
export function Offset({
  phase = "orbit",
  heading,
  accent,
  total,
  brand,
  brandScale,
  scale,
}: Props) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const palette = usePalette();
  const pigment = palette.id === "ember" ? (accent ?? "#ff4316") : palette.accent;
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const surface = canvas.current!;
    const ctx = surface.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas is unavailable.");
    const handle = delayRender("Offset typography");
    let active = true;
    loadFilmFont()
      .then(() => {
        if (active)
          drawOffset(
            ctx,
            width,
            height,
            phase,
            heading,
            pigment,
            Math.min(1, frame / Math.max(1, total - 1)),
            brand,
            scale,
            brandScale,
          );
      })
      .catch(cancelRender)
      .finally(() => {
        if (active) {
          active = false;
          continueRender(handle);
        }
      });
    return () => {
      if (active) continueRender(handle);
      active = false;
    };
  }, [frame, total, width, height, heading, phase, pigment, brand, scale, brandScale]);
  return (
    <AbsoluteFill style={{ background: "#f3f2ef" }}>
      <canvas
        ref={canvas}
        width={width}
        height={height}
        style={{ width: "100%", height: "100%" }}
      />
    </AbsoluteFill>
  );
}
