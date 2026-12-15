"use client";
import { useEffect, useRef, useState } from "react";
import type { MotionValue } from "motion/react";
import { Pause, Play, MoveHorizontal, Check, ArrowDownRight } from "lucide-react";
import { sculpture } from "@/remotion/blocks/offset-geometry";

export const colors = [
  ["Vermilion", "#ff4316"],
  ["Cobalt", "#264fe5"],
  ["Jade", "#139778"],
  ["Carbon", "#41444b"],
] as const;
function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

export function Kinetic({
  onTry,
  obscured,
  travel,
}: {
  onTry: (color: string) => void;
  obscured: boolean;
  travel: MotionValue<number>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(0);
  const [preference, setPreference] = useState<boolean>();
  const [quiet, setQuiet] = useState(true);
  const paused = preference ?? quiet;
  const motion = useRef({
    angle: 0.24,
    velocity: 0,
    tilt: 0,
    tiltGoal: 0,
    angleGoal: 0.24,
    ink: rgb(colors[0][1]),
    target: rgb(colors[0][1]),
    scroll: 0,
    dragging: false,
    x: 0,
    when: 0,
  });
  useEffect(() => {
    const node = canvas.current!,
      m = motion.current;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setQuiet(media.matches);
    update();
    media.addEventListener("change", update);
    let raf = 0,
      last = 0,
      visible = true,
      dirty = true;
    function queue() {
      if (!raf && visible && !document.hidden && !obscured) raf = requestAnimationFrame(tick);
    }
    function invalidate() {
      dirty = true;
      queue();
    }
    function tick(now: number) {
      raf = 0;
      if (!visible || document.hidden || obscured) return;
      if (!dirty && now - last < 1000 / 32) {
        queue();
        return;
      }
      const dt = Math.min(0.055, (now - last) / 1000);
      last = now;
      const follow = quiet ? 1 : 1 - Math.exp(-dt * 15);
      if (!paused && !m.dragging) m.angleGoal += dt * 0.24;
      if (!m.dragging && Math.abs(m.velocity) > 0.0001) {
        m.angleGoal += m.velocity * dt;
        m.velocity *= Math.exp(-dt * 5.2);
      }
      m.angle += (m.angleGoal - m.angle) * (m.dragging ? 1 : follow);
      m.tilt += (m.tiltGoal - m.tilt) * follow;
      let changing = false;
      const ink =
        "#" +
        m.ink
          .map((v, i) => {
            const next = v + (m.target[i] - v) * follow;
            if (Math.abs(next - m.target[i]) > 0.35) changing = true;
            m.ink[i] = next;
            return Math.round(next).toString(16).padStart(2, "0");
          })
          .join("");
      if (ctx) {
        const w = node.width,
          h = node.height;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w * 0.5, h * 0.49);
        const scale = Math.min(w * 0.45, h * 0.45);
        ctx.scale(scale, scale);
        if (quiet) m.scroll = 0;
        else if (!paused) m.scroll = travel.get();
        sculpture(ctx, "orbit", 0.55, ink, {
          spin: m.angle + m.scroll * 1.8,
          tilt: m.tilt + m.scroll * 0.48,
        });
        ctx.restore();
      }
      dirty = false;
      if (
        !paused ||
        changing ||
        Math.abs(m.angleGoal - m.angle) > 0.0004 ||
        Math.abs(m.tiltGoal - m.tilt) > 0.001 ||
        Math.abs(m.velocity) > 0.001
      )
        queue();
    }
    function size() {
      const width = Math.min(1480, Math.round(node.clientWidth * Math.min(devicePixelRatio, 2)));
      if (!width) return;
      node.width = width;
      node.height = Math.round((width * node.clientHeight) / node.clientWidth);
      invalidate();
    }
    const resize = new ResizeObserver(size);
    resize.observe(node);
    const observe = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) invalidate();
    });
    observe.observe(node);
    const end = (e: PointerEvent) => {
      if (!node.hasPointerCapture(e.pointerId)) return;
      node.releasePointerCapture(e.pointerId);
      m.dragging = false;
      m.tiltGoal = 0;
      if (nowSince(m.when) > 80 || quiet || paused) m.velocity = 0;
      invalidate();
    };
    function nowSince(t: number) {
      return performance.now() - t;
    }
    const start = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      node.setPointerCapture(e.pointerId);
      m.dragging = true;
      m.velocity = 0;
      m.x = e.clientX;
      m.when = performance.now();
      m.angleGoal = m.angle;
    };
    const move = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (m.dragging) {
        const delta = ((e.clientX - m.x) / node.clientWidth) * Math.PI * 2;
        m.angleGoal += delta;
        m.velocity = Math.min(4, Math.max(-4, (delta * 1000) / Math.max(10, nowSince(m.when))));
        m.x = e.clientX;
        m.when = performance.now();
      } else if (!quiet && !paused && e.pointerType === "mouse") {
        m.tiltGoal = (e.offsetY / node.clientHeight - 0.5) * 0.34;
      }
      invalidate();
    };
    const leave = () => {
      m.tiltGoal = 0;
      invalidate();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        m.angleGoal += e.key === "ArrowRight" ? 0.32 : -0.32;
        invalidate();
      }
    };
    node.addEventListener("keydown", key);
    node.addEventListener("pointerdown", start);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
    node.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", invalidate);
    size();
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      observe.disconnect();
      media.removeEventListener("change", update);
      node.removeEventListener("keydown", key);
      node.removeEventListener("pointerdown", start);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", end);
      node.removeEventListener("pointercancel", end);
      node.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", invalidate);
      m.dragging = false;
    };
  }, [paused, quiet, color, obscured, travel]);
  return (
    <figure className="kinetic">
      <div className="art">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label={
            "Offset in " + colors[color][0] + ". Drag or use left and right arrow keys to rotate."
          }
        />
        <span className="turn">
          <MoveHorizontal size={15} /> Drag to turn
        </span>
      </div>
      <figcaption>
        <button
          className="switch-motion"
          title={paused ? "Play sculpture" : "Pause sculpture"}
          onClick={() => setPreference(!paused)}
        >
          {paused ? (
            <Play size={13} fill="currentColor" />
          ) : (
            <Pause size={13} fill="currentColor" />
          )}
        </button>
        <div className="pigments" role="group" aria-label="Sculpture ink">
          {colors.map(([name, hex], i) => (
            <button
              key={hex}
              title={name}
              aria-label={"Sculpture in " + name}
              aria-pressed={i === color}
              style={{ backgroundColor: hex }}
              onClick={() => {
                motion.current.target = rgb(hex);
                setColor(i);
              }}
            >
              {i === color && <Check size={12} />}
            </button>
          ))}
        </div>
        <a href="#films" onClick={() => onTry(colors[color][1])}>
          Edit this film <ArrowDownRight size={14} />
        </a>
      </figcaption>
    </figure>
  );
}
