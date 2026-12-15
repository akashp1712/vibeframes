"use client";
import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Player, Thumbnail, type PlayerRef } from "@remotion/player";
import {
  ChevronDown,
  Expand,
  Film,
  Music2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  RectangleHorizontal,
  Frame,
  Check,
} from "lucide-react";
import type { Composition, Clip } from "@/harness/composition/schema";
import { totalFrames } from "@/harness/composition/mutations";
import { format, heading, move, pad, reframe, trim } from "@/harness/studio";
import { previewRange, type Focus } from "./playback";
import { VibeVideo } from "@/remotion/VibeVideo";

export const Still = memo(function Still({ s, cut }: { s: Clip; cut: Composition }) {
  const { width, height, fps } = cut;
  return (
    <span className="still" aria-hidden>
      <Thumbnail
        component={VibeVideo}
        compositionWidth={width}
        compositionHeight={height}
        durationInFrames={s.durationInFrames}
        fps={fps}
        frameToDisplay={Math.floor(s.durationInFrames * 0.57)}
        inputProps={{ composition: { width, height, fps, clips: [{ ...s, from: 0 }] } }}
        style={{ width: "100%", height: "100%" }}
      />
    </span>
  );
});

const AudioTrack = memo(function AudioTrack({ src, duration }: { src: string; duration: number }) {
  const [path, setPath] = useState("");
  useEffect(() => {
    const stop = new AbortController();
    (async () => {
      const file = await fetch("/" + src, { signal: stop.signal });
      const audio = await new OfflineAudioContext(1, 1, 12000).decodeAudioData(
        await file.arrayBuffer(),
      );
      const data = audio.getChannelData(0);
      const step = (duration * audio.sampleRate) / 540;
      let lines = "";
      for (let i = 0; i < 540; i++) {
        let peak = 0;
        for (let j = Math.floor(i * step); j < Math.min(data.length, (i + 1) * step); j += 3)
          peak = Math.max(peak, Math.abs(data[j]));
        const height = Math.max(0.5, Math.pow(peak, 0.58) * 15);
        lines += "M" + (2 * i + 1) + " " + (16 - height).toFixed(1) + "v" + (height * 2).toFixed(1);
      }
      if (!stop.signal.aborted) setPath(lines);
    })().catch(() => {
      /* The name remains available if the browser has no decoder. */
    });
    return () => stop.abort();
  }, [src, duration]);
  return (
    <div className="wave" title={src}>
      <svg viewBox="0 0 1080 32" preserveAspectRatio="none" aria-hidden>
        <path d={path} stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {!path && <span>{src.split("/").at(-1)}</span>}
    </div>
  );
});
export function clock(f: number, fps: number) {
  return pad(Math.floor(f / fps / 60)) + ":" + pad(Math.floor(f / fps) % 60) + ":" + pad(f % fps);
}

export function Stage({
  cut,
  player,
  onEdit,
  onSelect,
  locked,
  inspect,
  initialFrame,
}: {
  cut: Composition;
  player: RefObject<PlayerRef | null>;
  onEdit: (next: Composition, group?: string) => void;
  onSelect: (i: number) => void;
  locked: boolean;
  inspect: (i: number) => void;
  initialFrame: number;
}) {
  const [frame, setFrame] = useState(initialFrame);
  const [speed, setSpeed] = useState(1);
  const [focus, setFocus] = useState<Focus>();
  const firstPlay = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true),
    [muted, setMuted] = useState(false),
    [full, setFull] = useState(false),
    [guides, setGuides] = useState(false);
  const [marker, setMarker] = useState<number>();
  const track = useRef<HTMLDivElement>(null);
  const total = totalFrames(cut),
    { width, height, fps, clips } = cut;
  const index = Math.max(
    0,
    clips.findLastIndex((s) => s.from <= frame),
  );
  const range = useMemo(() => previewRange(clips, fps, focus), [clips, fps, focus]);
  const selected = range?.index ?? index;
  const boundary = selected || 1;
  const chooseRange = (kind: string) => {
    const p = player.current;
    if (!p) return;
    p.pause();
    if (kind !== "shot" && kind !== "cut") {
      setFocus(undefined);
      return;
    }
    const next = { kind, id: clips[kind === "cut" ? boundary : selected].id } as Focus;
    const bounds = previewRange(clips, fps, next);
    if (!bounds) return;
    firstPlay.current = false;
    setFocus(next);
    setLoop(true);
    p.seekTo(bounds.start);
    p.play();
  };
  const inputProps = useMemo(() => ({ composition: cut }), [cut]);
  useEffect(() => {
    const p = player.current!;
    const sync = () => {
      const f = p.getCurrentFrame();
      setFrame(f);
      if (range && (f < range.start || f > range.end)) setFocus(undefined);
    };
    const play = () => {
        if (firstPlay.current && p.getCurrentFrame() === initialFrame) p.seekTo(0);
        firstPlay.current = false;
        setPlaying(true);
      },
      pause = () => setPlaying(false),
      sound = () => setMuted(p.isMuted()),
      screen = () => setFull(p.isFullscreen());
    p.addEventListener("frameupdate", sync);
    p.addEventListener("play", play);
    p.addEventListener("pause", pause);
    p.addEventListener("ended", pause);
    p.addEventListener("mutechange", sound);
    p.addEventListener("fullscreenchange", screen);
    return () => {
      p.removeEventListener("frameupdate", sync);
      p.removeEventListener("play", play);
      p.removeEventListener("pause", pause);
      p.removeEventListener("ended", pause);
      p.removeEventListener("mutechange", sound);
      p.removeEventListener("fullscreenchange", screen);
    };
  }, [player, initialFrame, range]);
  useEffect(() => {
    onSelect(selected);
  }, [selected, onSelect]);
  const seek = (at: number, reset = true) => {
    firstPlay.current = false;
    if (reset) setFocus(undefined);
    player.current?.pause();
    player.current?.seekTo(Math.max(0, Math.min(total - 1, at)));
  };
  const timeAt = (x: number) => {
    const rect = track.current!.getBoundingClientRect();
    return Math.round(((x - rect.left) / rect.width) * total);
  };
  const ticks = Math.min(12, Math.max(1, Math.floor(total / fps)));
  const pct = (n: number) => (n / total) * 100 + "%";
  const hasSound = !!cut.narration || clips.some((s) => s.block === "Footage" && !s.props.muted);
  return (
    <main className="workbench">
      <div className="canvas-area">
        <div className="canvas-bar">
          <label className="vf-choice">
            <RectangleHorizontal size={15} />
            {format(cut)}
            <ChevronDown size={12} />
            <select
              aria-label="Aspect ratio"
              value={format(cut)}
              disabled={locked}
              onChange={(e) => onEdit(reframe(cut, e.target.value))}
            >
              <option>16:9</option>
              <option>9:16</option>
              <option>1:1</option>
            </select>
          </label>
          <span className="spec">
            {width} × {height} <b>·</b> {fps} fps
          </span>
          <div className="grow" />
          <label className="vf-choice preview-scope" data-active={!!range}>
            {range?.kind === "cut"
              ? "Cut " + pad(range.index) + " → " + pad(range.index + 1)
              : range
                ? "Shot " + pad(range.index + 1)
                : "Full film"}
            <ChevronDown size={12} />
            <select
              aria-label="Playback range"
              value={range?.kind ?? "film"}
              onChange={(e) => chooseRange(e.target.value)}
            >
              <option value="film">Full film</option>
              <option value="shot" disabled={clips[selected].durationInFrames < 2}>
                Loop shot {pad(selected + 1)}
              </option>
              {clips.length > 1 && (
                <option value="cut">
                  Loop cut {pad(boundary)} → {pad(boundary + 1)}
                </option>
              )}
            </select>
          </label>
          <label className="vf-choice preview-speed">
            {speed}×
            <select
              aria-label="Preview speed"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              {[0.25, 0.5, 1, 1.5].map((rate) => (
                <option value={rate} key={rate}>
                  {rate}×
                </option>
              ))}
            </select>
          </label>
          <button
            className="icon"
            title="Safe margins"
            aria-pressed={guides}
            onClick={() => setGuides(!guides)}
          >
            <Frame size={16} />
          </button>
          <button
            className="icon"
            title="Full screen"
            onClick={() => player.current?.requestFullscreen()}
          >
            <Expand size={15} />
          </button>
        </div>
        <div className="mat">
          <div
            className="viewer"
            style={{
              aspectRatio: width / height,
              width: "min(100cqw, " + (100 * width) / height + "cqh)",
            }}
          >
            <Player
              component={VibeVideo}
              ref={player}
              inputProps={inputProps}
              compositionWidth={width}
              compositionHeight={height}
              fps={fps}
              durationInFrames={total}
              style={{ width: "100%", height: "100%" }}
              initialFrame={Math.min(total - 1, initialFrame)}
              inFrame={range?.start}
              outFrame={range?.end}
              playbackRate={speed}
              loop={loop}
              controls={full}
              clickToPlay
              doubleClickToFullscreen
              spaceKeyToPlayOrPause={false}
              allowFullscreen
            />
            {guides && <div className="guides" />}
          </div>
        </div>
        <div className="transport">
          <div className="timecode">
            {clock(frame, fps)}
            <span> / {clock(total, fps)}</span>
          </div>
          <div className="shuttle">
            <button
              className="icon"
              title="Previous shot"
              onClick={() => seek(clips[Math.max(0, index - 1)].from)}
            >
              <SkipBack size={15} fill="currentColor" />
            </button>
            <button
              className="icon play"
              title={playing ? "Pause" : "Play"}
              onClick={(e) => player.current?.toggle(e)}
            >
              {playing ? (
                <Pause size={16} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" />
              )}
            </button>
            <button
              className="icon"
              title="Next shot"
              onClick={() => seek(clips[index + 1]?.from ?? total - 1)}
            >
              <SkipForward size={15} fill="currentColor" />
            </button>
          </div>
          <div className="options">
            <button
              className="icon"
              title="Loop"
              aria-pressed={loop}
              onClick={() => setLoop(!loop)}
            >
              <Repeat size={16} />
            </button>
            <button
              className="icon"
              title={muted ? "Unmute" : "Mute"}
              disabled={!hasSound}
              onClick={() => (muted ? player.current?.unmute() : player.current?.mute())}
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
        </div>
      </div>
      <section className="tracks" aria-label="Timeline">
        <div className="labels">
          <span>
            {" "}
            <Check size={12} />
          </span>
          <span title="Video">
            <Film size={15} />
          </span>
          {cut.narration && (
            <span title="Soundtrack">
              <Music2 size={15} />
            </span>
          )}
        </div>
        <div className="lanes" ref={track}>
          <div className="ruler">
            {range && (
              <i
                aria-hidden
                className="preview-band"
                style={{ left: pct(range.start), width: pct(range.end - range.start + 1) }}
              />
            )}
            {Array.from({ length: ticks + 1 }, (_, i) => (
              <span key={i} style={{ left: (i / ticks) * 100 + "%" }}>
                {+(((total / fps) * i) / ticks).toFixed(1)}s
              </span>
            ))}
            <input
              className="scrubber"
              aria-label="Playhead"
              type="range"
              min={0}
              max={total - 1}
              value={Math.min(frame, total - 1)}
              onChange={(e) => seek(+e.target.value, false)}
            />
          </div>
          <div className="segments">
            {clips.map((s, i) => (
              <div className="segment" key={s.id} style={{ width: pct(s.durationInFrames) }}>
                <button
                  type="button"
                  aria-label={"Select shot " + (i + 1)}
                  aria-current={i === index}
                  title={heading(s) + " · Double-click to edit"}
                  onDoubleClick={() => inspect(i)}
                  onClick={() => seek(s.from + Math.floor(s.durationInFrames * 0.55))}
                  draggable={!locked}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/vf-shot", String(i));
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = e.dataTransfer.getData("application/vf-shot");
                    if (from && !locked) {
                      const next = move(cut, +from, i);
                      onEdit(next);
                      seek(next.clips[i].from + Math.floor(next.clips[i].durationInFrames / 2));
                    }
                  }}
                >
                  <Still s={s} cut={cut} />
                  <span>
                    <small>{pad(i + 1)}</small>
                    {heading(s)}
                  </span>
                </button>
                {!!i && !locked && (
                  <button
                    type="button"
                    className="edge"
                    title="Drag to trim adjacent shots"
                    aria-label={"Trim before shot " + (i + 1)}
                    onKeyDown={(e) => {
                      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                        e.preventDefault();
                        e.stopPropagation();
                        onEdit(
                          trim(cut, i - 1, s.from + (e.key === "ArrowRight" ? 1 : -1)),
                          "trim" + i,
                        );
                      }
                    }}
                    onPointerDown={(e) => {
                      player.current?.pause();
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId))
                        setMarker(trim(cut, i - 1, timeAt(e.clientX)).clips[i].from);
                    }}
                    onPointerUp={(e) => {
                      setMarker(undefined);
                      onEdit(trim(cut, i - 1, timeAt(e.clientX)));
                    }}
                    onPointerCancel={() => setMarker(undefined)}
                  />
                )}
              </div>
            ))}
          </div>
          {cut.narration && (
            <button
              className="audio-lane"
              title="Seek in soundtrack"
              onClick={(e) => seek(timeAt(e.clientX))}
            >
              <AudioTrack
                key={cut.narration.audio}
                src={cut.narration.audio}
                duration={total / fps}
              />
            </button>
          )}
          <div className="needle" style={{ left: pct(marker ?? frame) }}>
            {marker !== undefined && <span>{clock(marker, fps)}</span>}
          </div>
        </div>
      </section>
    </main>
  );
}
