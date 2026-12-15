"use client";

import { Player, Thumbnail, type PlayerRef } from "@remotion/player";
import { ArrowRight, Play, RotateCcw, Check, SlidersHorizontal, Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { openOffset } from "@/app/studio/[projectId]/actions";
import { CompositionSchema } from "@/harness/composition/schema";
import { VibeVideo } from "@/remotion/VibeVideo";
import { Offset } from "@/remotion/blocks/Offset";
import { FLOOR } from "@/quality/policy";
import { Hero } from "./hero";
import offset from "../../../examples/offset.json";
import "./motion-room.css";

const sample = CompositionSchema.parse(offset);
const shotAt = (frame: number) =>
  Math.max(
    0,
    sample.clips.findLastIndex((clip) => clip.from <= frame),
  );
const lenses = ["Stack", "Detail", "Orbit", "Signature"];
export const inks = [
  ["Vermilion", "#ff4316"],
  ["Cobalt", "#264fe5"],
  ["Jade", "#139778"],
  ["Carbon", "#41444b"],
];
const sizes = [
  ["16:9", 1920, 1080],
  ["1:1", 1080, 1080],
  ["9:16", 1080, 1920],
] as const;

function Continue() {
  const { pending } = useFormStatus();
  return (
    <button className="room-open" disabled={pending}>
      {pending ? "Opening…" : "Open this cut"} <ArrowRight size={16} />
    </button>
  );
}

export function MotionRoom({ selection }: { selection: { color: string; version: number } }) {
  const [shutter, setShutter] = useState(false);
  const [shot, setShot] = useState(2);
  const [ink, setInk] = useState(inks[0][1]);
  const [size, setSize] = useState(0);
  const [titles, setTitles] = useState(offset.clips.map((s) => s.props.heading));
  const player = useRef<PlayerRef>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [original, setOriginal] = useState(true);
  const [started, setStarted] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [, width, height] = sizes[size];
  const inputProps = useMemo(
    () => ({
      composition: {
        ...sample,
        width,
        height,
        clips: sample.clips.map((s, i) => ({
          ...s,
          props: { ...s.props, heading: titles[i].trim() || s.props.heading, accent: ink },
        })),
      },
    }),
    [titles, ink, width, height],
  );
  useEffect(() => {
    const current = player.current;
    if (!current) return;
    const update = ({ detail }: { detail: { frame: number } }) => setShot(shotAt(detail.frame));
    current.addEventListener("frameupdate", update);
    return () => current.removeEventListener("frameupdate", update);
  }, [shutter, original]);
  const seek = (i: number) => {
    film.current?.pause();
    setOriginal(false);
    setStarted(false);
    player.current?.pause();
    player.current?.seekTo(sample.clips[i].from + 50);
    setShot(i);
  };
  useEffect(() => {
    if (!selection.version) return;
    const id = requestAnimationFrame(() => {
      setInk(selection.color);
      setShutter(false);
      seek(2);
    });
    return () => cancelAnimationFrame(id);
  }, [selection]);
  const playOriginal = async () => {
    const video = film.current;
    if (!video) return;
    player.current?.pause();
    setOriginal(true);
    setShot(0);
    setStarted(true);
    setPlaybackError(false);
    video.currentTime = 0;
    try {
      await video.play();
      if (!video.paused) video.focus({ preventScroll: true });
    } catch (error) {
      // Switching to an edit while the movie buffers also cancels play().
      if (video !== film.current || (error instanceof DOMException && error.name === "AbortError"))
        return;
      setPlaybackError(true);
      seek(0);
    }
  };
  return (
    <section className="motion-room wrap" id="films" aria-labelledby="film-title">
      <div className="section-line">
        <span>02</span> Interactive films
      </div>
      <div className="room-heading">
        <h2 className="display" id="film-title">
          Make it <em>yours.</em>
        </h2>
        <nav aria-label="Featured films">
          <button
            aria-pressed={!shutter}
            onClick={() => {
              if (shutter) {
                setShutter(false);
                if (original) setShot(2);
              }
            }}
          >
            Offset
          </button>
          <button
            aria-pressed={shutter}
            onClick={() => {
              setStarted(false);
              setShutter(true);
            }}
          >
            Shutter
          </button>
        </nav>
      </div>
      {shutter ? (
        <Hero embedded />
      ) : (
        <div className="room-work">
          <div className="room-film">
            <div className="room-stage">
              <video
                ref={film}
                hidden={!original}
                aria-label="Offset, a 12-second motion study with an instrumental score"
                poster="/films/offset/poster.webp"
                preload="none"
                playsInline
                controls={started}
                onTimeUpdate={(event) => {
                  if (original && started)
                    setShot(shotAt(Math.floor(event.currentTarget.currentTime * sample.fps)));
                }}
              >
                <source
                  media="(max-width: 760px)"
                  src="/films/offset/mobile.mp4"
                  type="video/mp4"
                />
                <source src="/films/offset/film.mp4" type="video/mp4" />
              </video>
              {original && !started && (
                <button
                  className="room-poster"
                  aria-label="Play Offset with sound"
                  onClick={playOriginal}
                >
                  <span>
                    <Play size={14} fill="currentColor" /> Play film{" "}
                    <time dateTime="PT12S">0:12</time>
                  </span>
                </button>
              )}
              {!original && (
                <Player
                  ref={player}
                  initialFrame={sample.clips[shot].from + 50}
                  component={VibeVideo}
                  inputProps={inputProps}
                  compositionWidth={width}
                  compositionHeight={height}
                  fps={sample.fps}
                  durationInFrames={360}
                  style={{ height: "100%", width: "100%" }}
                  clickToPlay
                  doubleClickToFullscreen
                  controls
                  showVolumeControls
                  hideControlsWhenPointerDoesntMove
                />
              )}
            </div>
            <div className="room-play">
              {original ? (
                <>
                  <button onClick={() => seek(shot)}>
                    <SlidersHorizontal size={14} /> Edit this shot
                  </button>
                  <span>Original　/　30 fps　/　Stereo</span>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      player.current?.seekTo(0);
                      player.current?.play();
                    }}
                  >
                    <Play size={13} fill="currentColor" /> Play my cut
                  </button>
                  <button onClick={playOriginal}>
                    <Film size={14} /> Watch original
                  </button>
                </>
              )}
            </div>
            {playbackError && (
              <p role="status" className="room-warning">
                The film could not load. Play the live preview or{" "}
                <a href="/films/offset/film.mp4">open the MP4</a>.
              </p>
            )}
            <nav className="room-strip" aria-label="Select shot">
              {inputProps.composition.clips.map((c, i) => (
                <button key={c.id} onClick={() => seek(i)} aria-pressed={shot === i}>
                  <div className="room-thumb">
                    <Thumbnail
                      component={Offset}
                      inputProps={{ ...c.props, total: 90 }}
                      compositionWidth={width}
                      compositionHeight={height}
                      durationInFrames={90}
                      fps={30}
                      frameToDisplay={50}
                      style={{ width: "100%", height: "100%" }}
                    />
                  </div>
                  <span>
                    0{i + 1}　{lenses[i]}
                  </span>
                </button>
              ))}
            </nav>
          </div>
          <form className="room-inspector" action={openOffset}>
            <input type="hidden" name="titles" value={JSON.stringify(titles)} />
            <input type="hidden" name="ink" value={ink} />
            <input type="hidden" name="format" value={sizes[size][0]} />
            <div className="room-label">
              <span>STUDY　01 / 02</span>
              <button
                type="button"
                aria-label="Reset edit"
                title="Reset edit"
                onClick={() => {
                  setInk(inks[0][1]);
                  setSize(0);
                  setTitles(offset.clips.map((s) => s.props.heading));
                  film.current?.pause();
                  film.current?.load();
                  setOriginal(true);
                  setStarted(false);
                  setPlaybackError(false);
                  setShot(2);
                }}
              >
                <RotateCcw size={15} />
              </button>
            </div>
            <h2>Offset</h2>
            <p>
              Watch 108 plates unfold into a loop. Pick a shot to change the type, ink or frame.
            </p>
            <label>
              Shot {shot + 1} · {lenses[shot]}
              <input
                type="text"
                maxLength={24}
                value={titles[shot]}
                onFocus={() => seek(shot)}
                onChange={(e) => setTitles(titles.map((t, i) => (i === shot ? e.target.value : t)))}
                placeholder={offset.clips[shot].props.heading}
              />
            </label>
            <fieldset>
              <legend>Ink</legend>
              <div className="room-inks">
                {inks.map(([name, color]) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    title={name}
                    aria-pressed={ink === color}
                    style={{ background: color }}
                    onClick={() => {
                      seek(shot);
                      setInk(color);
                    }}
                  >
                    {ink === color && <Check size={14} />}
                  </button>
                ))}
                <span>{inks.find((s) => s[1] === ink)?.[0]}</span>
              </div>
            </fieldset>
            <fieldset>
              <legend>Frame</legend>
              <div className="room-formats">
                {sizes.map(([name], i) => (
                  <button
                    type="button"
                    aria-pressed={size === i}
                    key={name}
                    onClick={() => {
                      setSize(i);
                      seek(shot);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="room-cta">
              <Continue />
              <span>Master requires {FLOOR}/100 on every shot.</span>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
