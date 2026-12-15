"use client";

import { screenShutter } from "@/app/studio/[projectId]/actions";
import { useRef } from "react";
import Link from "next/link";
import { Player, type PlayerRef } from "@remotion/player";
import { VibeVideo } from "@/remotion/VibeVideo";
import type { Composition } from "@/harness/composition/schema";
import type { Palette } from "@/remotion/palettes";

/** The main screen: a responsive stage with a refined Player experience. */
export function Stage({
  composition,
  frames,
  busy,
  palette,
}: {
  composition: Composition;
  frames: number;
  busy: boolean;
  palette: Palette;
}) {
  const player = useRef<PlayerRef>(null);
  const hasVideo = composition.clips.length > 0;
  const seconds = (Math.max(1, frames) / composition.fps).toFixed(1);

  return (
    <div className="studio-stage-inner">
      <div className="studio-frame">
        <div
          className="studio-screen"
          style={{
            aspectRatio: composition.width / composition.height,
            width: "min(100cqw, " + (100 * composition.width) / composition.height + "cqh)",
          }}
        >
          {hasVideo ? (
            <>
              <Player
                ref={player}
                component={VibeVideo}
                inputProps={{ composition, palette }}
                durationInFrames={Math.max(1, frames)}
                fps={composition.fps}
                compositionWidth={composition.width}
                compositionHeight={composition.height}
                style={{ width: "100%", height: "100%" }}
                controls
                autoPlay
                loop
                clickToPlay
                doubleClickToFullscreen
                spaceKeyToPlayOrPause
                allowFullscreen
                showVolumeControls
                hideControlsWhenPointerDoesntMove
                renderLoading={() => (
                  <div className="studio-screen-empty">
                    <div className="studio-reel">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    loading preview
                  </div>
                )}
              />
            </>
          ) : (
            <div className="studio-screen-empty">
              <div className="studio-reel">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              {busy ? (
                "directing your video"
              ) : (
                <>
                  <Link href="/" className="studio-send">
                    Edit Offset →
                  </Link>
                  <form action={screenShutter}>
                    <button className="studio-send">Screen Shutter →</button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {hasVideo && (
        <nav aria-label="Inspect shot" className="studio-inspect">
          <div className="studio-index">
            <span>
              {composition.width} × {composition.height}
            </span>
            <span>
              {seconds}s · {composition.fps} fps
            </span>
          </div>
          <div className="studio-cues">
            {composition.clips.map((clip, i) => (
              <button
                key={clip.id}
                title={clip.id}
                onClick={() => {
                  player.current?.pause();
                  player.current?.seekTo(clip.from + Math.floor(clip.durationInFrames / 2));
                }}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>{" "}
                {String(clip.props.heading || clip.props.title || clip.block)}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
