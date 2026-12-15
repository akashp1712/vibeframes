import { AbsoluteFill, Audio, Freeze, staticFile, useCurrentFrame } from "remotion";
import { editPlan } from "./edit";
import { Captions } from "./Captions";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { Backdrop } from "./blocks/Backdrop";
import { ThroughLine } from "./blocks/ThroughLine";
import { Offset } from "./blocks/Offset";
import { Footage } from "./blocks/Footage";
import { ShutterStudy } from "./blocks/ShutterStudy";
import { OpticalStudy } from "./blocks/OpticalStudy";
import { KineticTitle } from "./blocks/KineticTitle";
import { BulletReveal } from "./blocks/BulletReveal";
import { StatReveal } from "./blocks/StatReveal";
import { LogoOutro } from "./blocks/LogoOutro";
import { BarChart } from "./blocks/BarChart";
import { CodeReveal } from "./blocks/CodeReveal";
import { FlowDiagram } from "./blocks/FlowDiagram";
import { SplitCompare } from "./blocks/SplitCompare";
import { BigQuote } from "./blocks/BigQuote";
import { DeviceMockup } from "./blocks/DeviceMockup";
import { AudioPulse } from "./blocks/AudioPulse";
import { LowerThird } from "./blocks/LowerThird";
import { WipeReveal } from "./blocks/WipeReveal";
import { ProgressTrack } from "./blocks/ProgressTrack";
import { TitleCard } from "./blocks/TitleCard";
import { Outro } from "./blocks/Outro";
import { PaletteProvider } from "./palette-context";
import { DEFAULT_PALETTE, type Palette } from "./palettes";
import type { Composition } from "@/harness/composition/schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BLOCKS: Record<string, React.ComponentType<any>> = {
  Offset,
  Footage,
  ShutterStudy,
  OpticalStudy,
  KineticTitle,
  BulletReveal,
  StatReveal,
  LogoOutro,
  BarChart,
  CodeReveal,
  FlowDiagram,
  SplitCompare,
  BigQuote,
  DeviceMockup,
  AudioPulse,
  LowerThird,
  WipeReveal,
  ProgressTrack,
  // legacy aliases
  TitleCard,
  Outro,
};

function HoldTail({ duration, children }: { duration: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  return (
    <Freeze frame={duration - 1} active={frame >= duration}>
      {children}
    </Freeze>
  );
}

/**
 * A gentle, continuous "camera" — a slow zoom + drift on scene content so
 * nothing sits perfectly still. Ken-Burns-lite; alternates direction per scene.
 */
const CameraDrift: React.FC<{ index: number; children: React.ReactNode }> = ({
  index,
  children,
}) => {
  const frame = useCurrentFrame();
  const dir = index % 2 === 0 ? 1 : -1;
  const scale = 1.02 + 0.03 * (0.5 + 0.5 * Math.sin(frame / 120));
  const x = Math.sin(frame / 140) * 10 * dir;
  const y = Math.cos(frame / 160) * 8 * dir;
  return (
    <AbsoluteFill style={{ transform: `scale(${scale}) translate(${x}px, ${y}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/**
 * The whole video as a pure function of the composition JSON. Scenes flow into
 * each other via explicit cuts, dissolves and pushes.
 * Powers both <Player> and renderMedia().
 */
export const VibeVideo: React.FC<{ composition: Composition; palette?: Palette }> = ({
  composition,
  palette = DEFAULT_PALETTE,
}) => {
  const clips = composition.clips.filter((c) => BLOCKS[c.block]);
  const plan = editPlan(clips, composition.fps);
  const totalFrames = clips.reduce((max, c) => Math.max(max, c.from + c.durationInFrames), 0);

  // Build a flat list of alternating Transition / Sequence children —
  // TransitionSeries reads its DIRECT children, so no wrapper fragments.
  const children: React.ReactNode[] = [];
  clips.forEach((clip, i) => {
    const Block = BLOCKS[clip.block];
    const cameraInBlock =
      clip.block === "Offset" ||
      clip.block === "Footage" ||
      clip.block === "OpticalStudy" ||
      clip.block === "ShutterStudy";
    const { incoming, duration } = plan[i];
    if (incoming) {
      children.push(
        <TransitionSeries.Transition
          key={`t-${clip.id}`}
          presentation={
            clip.props.transition === "push" ? slide({ direction: "from-right" }) : fade()
          }
          timing={springTiming({ config: { damping: 200 }, durationInFrames: incoming })}
        />,
      );
    }
    children.push(
      <TransitionSeries.Sequence key={clip.id} durationInFrames={duration}>
        <HoldTail duration={clip.durationInFrames}>
          {cameraInBlock ? (
            <Block {...clip.props} total={clip.durationInFrames} />
          ) : (
            <CameraDrift index={i}>
              <Block accent={palette.accent} {...clip.props} total={clip.durationInFrames} />
            </CameraDrift>
          )}
        </HoldTail>
      </TransitionSeries.Sequence>,
    );
  });

  return (
    <PaletteProvider value={palette}>
      <AbsoluteFill style={{ background: palette.bg }}>
        {!clips.every((c) => c.block === "Offset") && (
          <>
            <Backdrop hue={palette.hue} />
            <ThroughLine accent={palette.accent} durationInFrames={totalFrames} />
          </>
        )}
        <TransitionSeries>{children}</TransitionSeries>
        {composition.narration && <Audio src={staticFile(composition.narration.audio)} />}
        {composition.narration && <Captions captions={composition.narration.captions} />}
      </AbsoluteFill>
    </PaletteProvider>
  );
};
