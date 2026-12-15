"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  Github,
  Maximize2,
  Menu,
  Play,
  X,
} from "lucide-react";
import {
  type MotionStyle,
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useInView,
  useScroll,
} from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { LocalDirector } from "@/components/local/LocalDirector";
import { useTour } from "./use-tour";
import { Kinetic, colors } from "./Kinetic";
import "./landing.css";
const MotionRoom = dynamic(() => import("./MotionRoom").then((m) => m.MotionRoom), {
  loading: () => (
    <div className="film-loading" role="status">
      Loading films…
    </div>
  ),
});
const repo = "https://github.com/akashp1712/vibeframes";
const tour = [
  {
    image: "brand",
    label: "Brand",
    heading: "Set the look.",
    body: "Save your wordmark, colors, voice and reference images. Reuse them across films.",
  },
  {
    image: "brief",
    label: "Brief",
    heading: "Plan the story.",
    body: "Write a few lines. The Director combines them with your brand and the shots you select to prepare a prompt.",
  },
  {
    image: "edit",
    label: "Edit",
    heading: "Work shot by shot.",
    body: "Scrub the timeline, trim a cut or change the type. Local edits use no model calls.",
  },
  {
    image: "review",
    label: "Review",
    heading: "Compare takes.",
    body: "Play both versions before applying an edit. Review the final render with sound and score every shot before releasing the master.",
  },
];
const curve = [0.22, 0.71, 0.2, 1] as const;
function BrandMark() {
  return (
    <a href="#top" className="monogram">
      <svg viewBox="0 0 26 26" width="27" height="27" fill="currentColor" aria-hidden>
        <path d="M0 4h6.4l6.4 18H6.4zM8.2 4h6.4l2.25 6.4-3.15 9zm8.6 0H26l-8 18h-3.2l4.35-12z" />
      </svg>{" "}
      VibeFrames
    </a>
  );
}
function Dialog({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      className="pop"
      aria-label={name}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button className="dismiss" aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Inside() {
  const { track, stage, index, choose } = useTour(tour.length);
  const [enlarged, setEnlarged] = useState(false);
  const item = tour[index];
  const quiet = useReducedMotion();
  const next = (n: number) => choose((index + n + tour.length) % tour.length);
  const controls = (
    <div className="advance">
      <button onClick={() => next(-1)} aria-label="Previous Studio screen">
        <ArrowLeft size={18} />
      </button>
      <button onClick={() => next(1)} aria-label="Next Studio screen">
        <ArrowRight size={18} />
      </button>
    </div>
  );
  const screen = (
    <Image
      src={"/tour/" + item.image + ".webp"}
      unoptimized
      width={1716}
      height={1102}
      draggable={false}
      alt={"VibeFrames " + item.label + " screen for the Forma launch film"}
    />
  );
  return (
    <section id="studio" className="walkthrough" aria-label="Studio tour" ref={track}>
      <div className="tour-dock" ref={stage}>
        <div className="tour-content wrap">
          <div className="section-line">
            <span>01</span> Inside Studio
            <a className="tour-skip" href="#films">
              Skip to films <ArrowDown size={14} />
            </a>
          </div>
          <div className="tour-layout">
            <div className="tour-notes">
              <h2 className="display">
                You call
                <br /> <em>the shots.</em>
              </h2>
              <div className="stops" role="group" aria-label="Inside Studio">
                {tour.map((s, i) => (
                  <button key={s.image} onClick={() => choose(i)} aria-pressed={i === index}>
                    <span className="stop-title">
                      {s.label}
                      <ArrowUpRight size={17} />
                    </span>
                    <span aria-hidden={i !== index} className="stop-content">
                      <span>
                        <span>{s.body}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="tour-art">
              <div className="studio-shot">
                <button aria-label="Enlarge Studio preview" onClick={() => setEnlarged(true)}>
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={item.image}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: quiet ? 0 : 0.24, ease: curve }}
                    >
                      <span className="tour-window">{screen}</span>
                      <span aria-hidden="true" className={"tour-detail focus-" + item.image}>
                        <Image
                          src={"/tour/" + item.image + ".webp"}
                          alt=""
                          unoptimized
                          width={1716}
                          height={1102}
                          draggable={false}
                        />
                      </span>
                    </motion.span>
                  </AnimatePresence>
                  <i>
                    <Maximize2 size={17} />
                  </i>
                </button>
              </div>
              <div className="tour-caption">
                <span aria-live="polite">
                  <small>0{index + 1} / 04</small> {item.heading}
                </span>
                {controls}
              </div>
              <p className="compact-note">{item.body}</p>
            </div>
          </div>
        </div>
      </div>
      {enlarged && (
        <Dialog name="Inside Studio" close={() => setEnlarged(false)}>
          {screen}
          <div className="theatre-bar">
            {item.heading}
            {controls}
          </div>
        </Dialog>
      )}
    </section>
  );
}
function Workshop({ selection }: { selection: { color: string; version: number } }) {
  const wrap = useRef<HTMLDivElement>(null);
  const close = useInView(wrap, { once: true, margin: "800px 0px" });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const jump = () => {
      if (location.hash === "#films") setReady(true);
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  return (
    <div className="workshop" id="films" ref={wrap}>
      {close || ready || selection.version ? (
        <MotionRoom selection={selection} />
      ) : (
        <div className="film-loading" />
      )}
    </div>
  );
}
export function Landing() {
  const cover = useRef<HTMLDivElement>(null);
  const { scrollYProgress: travel } = useScroll({
    target: cover,
    offset: ["start start", "end start"],
  });
  const [filmOpen, setFilmOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [selection, setSelection] = useState<{ color: string; version: number }>({
    color: colors[0][1],
    version: 0,
  });
  const close = () => setFilmOpen(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const openStudio = (
    <Link className="pill" href="/studio" prefetch={false}>
      Open Studio <ArrowRight size={17} />
    </Link>
  );
  const openFilm = () => {
    document
      .querySelectorAll<HTMLVideoElement | HTMLAudioElement>(".workshop video,.workshop audio")
      .forEach((el) => el.pause());
    setFilmOpen(true);
  };
  return (
    <MotionConfig reducedMotion="user">
      <div className="vf-site" id="top">
        <header className="mast wrap">
          <BrandMark />
          <nav className={menu ? "expanded" : ""} id="primary" onClick={() => setMenu(false)}>
            <a href="#studio">Studio tour</a>
            <a href="#films">Films</a>
            <a href="#local">Local setup</a>
            <a href={repo} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} />
            </a>
          </nav>
          <Link href="/studio" prefetch={false} className="start">
            Open Studio <ArrowUpRight size={16} />
          </Link>
          <button
            className="menu-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-controls="primary"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </header>
        <main>
          <motion.div
            className="cover wrap"
            ref={cover}
            style={{ "--travel": travel } as MotionStyle}
          >
            <div className="pitch">
              <div className="prologue">
                <span className="signal" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                Motion design studio
              </div>
              <h1 className="display">
                <span>Your brief,</span> <em>in motion.</em>
              </h1>
              <p>
                Turn a few lines into an editable film. Bring your own AI model, direct every shot
                and render locally.
              </p>
              <div className="launch">
                {openStudio}
                <button className="play-reel" onClick={openFilm}>
                  <span>
                    <Play size={13} fill="currentColor" />
                  </span>
                  Play film <small>0:12</small>
                </button>
              </div>
            </div>
            <Kinetic
              travel={travel}
              obscured={filmOpen}
              onTry={(color) => setSelection((v) => ({ color, version: v.version + 1 }))}
            />
            <a className="tour-jump" href="#studio" aria-label="Explore Studio">
              <ArrowDown size={16} />
            </a>
          </motion.div>
          <Inside />
          <Workshop selection={selection} />
          <section id="local" className="setup-panel">
            <div className="wrap">
              <div className="section-line">
                <span>03</span> Local setup
              </div>
              <div className="get-started">
                <div>
                  <h2 className="display">
                    Your tools.
                    <br />
                    <em>Your studio.</em>
                  </h2>
                  {openStudio}
                </div>
                <div className="local-copy">
                  <p>
                    Choose OpenAI, Anthropic, Gemini or Grok. A lighter model can handle individual
                    shots. Change colors, typography and timing without making a model call.
                  </p>
                  <p>
                    Prefer the terminal? Export your project and brief to an existing coding
                    session.
                  </p>
                  <details>
                    <summary>
                      Use Claude Code or Codex <ChevronRight size={16} />
                    </summary>
                    <p>
                      In a{" "}
                      <a href={repo} target="_blank" rel="noreferrer">
                        local checkout
                      </a>{" "}
                      with Node 24 and pnpm, run <code>pnpm install</code>, then launch your agent.
                    </p>
                    <LocalDirector />
                  </details>
                </div>
              </div>
              <footer>
                <BrandMark />
                <span>Built with Mastra and Remotion</span>
                <a href={repo} target="_blank" rel="noreferrer">
                  <Github size={15} />
                  GitHub
                </a>
                <a href="#top" aria-label="Back to top">
                  <ArrowUp size={18} />
                </a>
              </footer>
            </div>
          </section>
        </main>
        {filmOpen && (
          <Dialog name="Offset film" close={close}>
            <video
              autoPlay
              playsInline
              controls
              aria-label="Offset with sound"
              poster="/films/offset/poster.webp"
            >
              <source media="(max-width:760px)" src="/films/offset/mobile.mp4" type="video/mp4" />
              <source src="/films/offset/film.mp4" type="video/mp4" />
            </video>
            <div className="theatre-bar">
              <span>
                Offset <small>0:12 · Stereo</small>
              </span>
              <a href="#films" onClick={close}>
                Edit the film <ArrowRight size={15} />
              </a>
            </div>
          </Dialog>
        )}
      </div>
    </MotionConfig>
  );
}
