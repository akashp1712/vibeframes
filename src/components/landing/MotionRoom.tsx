"use client";

import { Player, Thumbnail, type PlayerRef } from "@remotion/player";
import { ArrowRight, ArrowUpRight, Play, RotateCcw, Check } from "lucide-react";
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
const lenses = ["Stack", "Detail", "Orbit", "Signature"];
const inks = [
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

export function MotionRoom() {
  const [shutter, setShutter] = useState(false);
  const [shot, setShot] = useState(2);
  const [ink, setInk] = useState(inks[0][1]);
  const [size, setSize] = useState(0);
  const [titles, setTitles] = useState(offset.clips.map((s) => s.props.heading));
  const player = useRef<PlayerRef>(null);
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
    const update = ({ detail }: { detail: { frame: number } }) =>
      setShot(Math.min(3, Math.floor(detail.frame / 90)));
    current.addEventListener("frameupdate", update);
    return () => current.removeEventListener("frameupdate", update);
  }, [shutter]);
  const seek = (i: number) => {
    player.current?.pause();
    player.current?.seekTo(sample.clips[i].from + 50);
    setShot(i);
  };
  return (
    <div className="motion-room">
      <div className="room-heading">
        <h1>
          Motion <em>studio.</em>
        </h1>
        <nav aria-label="Featured films">
          <button
            aria-pressed={!shutter}
            onClick={() => {
              setShutter(false);
              setShot(2);
            }}
          >
            Offset
          </button>
          <button aria-pressed={shutter} onClick={() => setShutter(true)}>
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
              <Player
                ref={player}
                initialFrame={230}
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
            </div>
            <div className="room-play">
              <button
                onClick={() => {
                  player.current?.seekTo(0);
                  player.current?.play();
                }}
              >
                <Play size={13} fill="currentColor" /> Play from start
              </button>
              <span>00:12　/　30 fps　/　Stereo</span>
            </div>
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
                  seek(2);
                }}
              >
                <RotateCcw size={15} />
              </button>
            </div>
            <h2>Offset</h2>
            <p>
              One stack of 108 plates unfolds into a loop. Change the type, ink and frame as it
              plays.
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
                    onClick={() => setInk(color)}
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
      <a className="room-next" href="#local">
        Direct with Claude Code or Codex <ArrowUpRight size={15} />
      </a>
    </div>
  );
}
