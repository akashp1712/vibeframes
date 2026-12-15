import { useEffect, useRef, useState } from "react";

// The sticky element takes one viewport. The remaining height is the timeline.
// Scroll and the step buttons share this coordinate, including on the way back.
export function useTour(count: number) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const active = useRef(0);
  const last = count - 1;

  useEffect(() => {
    const root = track.current!;
    const dock = stage.current!;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const { top, height } = root.getBoundingClientRect();
      const run = height - dock.offsetHeight;
      if (run <= 1) return;
      const progress = Math.min(1, Math.max(0, -top / run));
      const chapter = progress * last;
      const step = Math.round(chapter);
      if (step !== active.current) {
        active.current = step;
        setIndex(step);
      }
      if (top > window.innerHeight || top + height < 0) return;
      // Independent travel for the window and the raised part of its interface.
      const approach = Math.max(
        -1,
        Math.min(1, (top > 0 ? top : Math.min(0, top + run)) / dock.offsetHeight),
      );
      dock.style.setProperty("--approach", String(approach));
      dock.style.setProperty("--progress", String(progress));
      dock.style.setProperty("--drift", String(Math.sin(chapter * Math.PI * 2)));
    };
    const refresh = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(root);
    observer.observe(dock);
    window.addEventListener("scroll", refresh, { passive: true });
    window.addEventListener("resize", refresh);
    paint();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", refresh);
      window.removeEventListener("resize", refresh);
    };
  }, [last]);

  const choose = (step: number) => {
    const root = track.current!,
      dock = stage.current!;
    const { top, height } = root.getBoundingClientRect();
    const run = height - dock.offsetHeight;
    if (run > 1) {
      // The artwork crossfades. Jump directly to the matching point to avoid
      // flying through intermediate chapters or fighting a touch gesture.
      window.scrollTo({ top: window.scrollY + top + (run * step) / last, behavior: "instant" });
    }
    active.current = step;
    setIndex(step);
  };
  return { track, stage, index, choose };
}
