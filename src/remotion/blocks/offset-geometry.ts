import type { OffsetShot } from "./Offset";

const { PI, sin, cos, pow, min, max, abs } = Math;
const smooth = (v: number) => {
  const t = max(0, min(1, v));
  return t * t * t * (10 + t * (-15 + 6 * t));
};
const shots = {
  fan: ["One frame.", "01", "Stack"],
  detail: ["Offset.", "02", "Detail"],
  orbit: ["In motion.", "03", "Orbit"],
  signature: ["VibeFrames", "04", "Signature"],
};
type Point = [number, number, number];

// Cross sections of one twisted ring. Render back to front, with a separate bevel
// highlight and contact shadow on every plate. The same function handles seeking.
export function sculpture(
  ctx: CanvasRenderingContext2D,
  phase: OffsetShot,
  p: number,
  ink: string,
  view?: { spin: number; tilt: number },
) {
  const macro = phase === "detail",
    fan = phase === "fan",
    end = phase === "signature";
  const open = fan ? 0.035 + 0.64 * smooth((p - 0.04) / 0.93) : 1;
  const t = fan ? 0.3 + p * 0.6 : macro ? 0.9 + p * 0.65 : end ? 2.4 + p * 0.45 : 1.55 + p * 0.85;
  const yaw = view
    ? 0.3 * cos(view.spin) + view.tilt
    : fan
      ? -0.72 + p * 0.67
      : macro
        ? 0.26 - 0.5 * p
        : 0.28 * cos(t * 3);
  const pitch = view
    ? -0.54 + 0.21 * sin(view.spin * 2)
    : fan
      ? -0.6 - 0.55 * p
      : macro
        ? -0.83
        : -0.62 + 0.36 * cos(t * 3);
  const roll = view
    ? -0.18 + 0.38 * sin(view.spin)
    : fan
      ? -0.26 - 0.3 * p
      : macro
        ? -0.75 + p * 0.7
        : -0.38 + t * 0.44;
  const twist = fan ? 1.8 * smooth(p) : 1;
  const rotate = (x: number, y: number, z: number): Point => {
    const a = cos(yaw) * x + sin(yaw) * z,
      b = cos(yaw) * z - sin(yaw) * x;
    const d = cos(pitch) * y - sin(pitch) * b;
    return [
      a * cos(roll) - d * sin(roll),
      a * sin(roll) + d * cos(roll),
      sin(pitch) * y + cos(pitch) * b,
    ];
  };
  const rgb = (ink.match(/[a-f0-9]{2}/gi) ?? ["ff", "43", "16"]).map((s) => parseInt(s, 16));
  const paint = (gain: number, light = 0) =>
    "rgb(" + rgb.map((v) => Math.round(v * gain + light)).join(",") + ")";
  const plates = Array.from({ length: 108 }, (_, i) => {
    const u = i / 108,
      a = fan
        ? PI * 0.5 + (u - 0.5) * 2 * PI * open
        : u * PI * 2 + (view ? 0.17 * cos(view.spin) : t * 0.42);
    const b = fan
      ? (u - 0.5) * PI * twist + 0.22
      : a * 1.5 - (view ? view.spin * 2 + 0.5 : t * 2.7);
    const r = fan ? 0.62 : 0.59;
    const center = rotate(r * cos(a), r * sin(a) - (fan ? 0.55 * (1 - smooth(p)) : 0), 0);
    const right = rotate(cos(a) * cos(b), sin(a) * cos(b), sin(b));
    const up = rotate(-cos(a) * sin(b), -sin(a) * sin(b), cos(b));
    const normal = rotate(-sin(a), cos(a), 0);
    return { center, right, up, normal };
  }).sort((a, b) => a.center[2] - b.center[2]);
  for (const { center, right, up, normal } of plates) {
    const project = (x: number, y: number): [number, number] => {
      const f = 4.9 / (4.9 - center[2] - x * right[2] - y * up[2]);
      return [
        (center[0] + x * right[0] + y * up[0]) * f,
        (center[1] + x * right[1] + y * up[1]) * f,
      ];
    };
    const path = new Path2D();
    const corners = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
    for (const [i, [x, y]] of corners.entries()) {
      const start = project(x * (0.34 - (i % 2 ? 0.038 : 0)), y * (0.216 - (i % 2 ? 0 : 0.038)));
      if (i === 0) path.moveTo(...start);
      else path.lineTo(...start);
      path.quadraticCurveTo(
        ...project(x * 0.34, y * 0.216),
        ...project(x * (0.34 - (i % 2 ? 0 : 0.038)), y * (0.216 - (i % 2 ? 0.038 : 0))),
      );
    }
    path.closePath();
    const facing = abs(normal[2]);
    const key = 0.38 + 0.66 * facing + 0.18 * center[2];
    const sheen = pow(abs(right[1] * 0.85 + right[2] * 0.5), 8);
    const g = ctx.createLinearGradient(...project(-0.34, -0.21), ...project(0.34, 0.21));
    g.addColorStop(0, paint(key * 1.2, 22 + sheen * 44));
    g.addColorStop(0.45, paint(key * 0.64, 1));
    g.addColorStop(0.8, paint(key * 0.96, 5));
    g.addColorStop(1, paint(key * 1.22, 20 * sheen));
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.lineWidth = 0.009;
    ctx.strokeStyle = paint(key * 0.55);
    ctx.stroke(path);
    const rim = ctx.createLinearGradient(...project(-0.25, -0.216), ...project(0.31, 0.216));
    rim.addColorStop(0, paint(1.1, 35 + sheen * 105));
    rim.addColorStop(0.52, paint(0.75 + 0.28 * facing, 10));
    rim.addColorStop(1, paint(1, 24 + pow(abs(up[1]), 8) * 68));
    ctx.lineWidth = end ? 0.0068 : 0.0055;
    ctx.strokeStyle = rim;
    ctx.stroke(path);
  }
}

export function drawOffset(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: OffsetShot,
  heading: string | undefined,
  ink: string,
  p: number,
  brand?: string,
  textScale = 1,
  brandScale = 1,
) {
  const [copy, number, caption] = shots[phase];
  const unit = min(w, h),
    tall = h > w * 1.08,
    square = !tall && w < 1.4 * h;
  const macro = phase === "detail",
    end = phase === "signature",
    fan = phase === "fan";
  const bg = ctx.createLinearGradient(0, 0, w * 0.7, h);
  bg.addColorStop(0, "#fbfaf7");
  bg.addColorStop(1, "#dedfdf");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const scale =
    (square ? 0.76 : 1) *
    (fan
      ? 0.59 - 0.226 * smooth(p)
      : macro
        ? 1.23 + 0.26 * p
        : end
          ? 0.153 + 0.25 * (1 - smooth(p * 1.8))
          : 0.386 + 0.012 * (1 - smooth(p * 1.5))) *
    unit;
  const cx = macro ? w * 0.4 : end ? w * 0.5 : tall || square ? w * 0.5 : w * (fan ? 0.733 : 0.704);
  const cy = macro
    ? h * 0.38
    : end
      ? h * (0.49 - 0.12 * smooth(p * 1.8))
      : tall
        ? h * 0.435
        : square
          ? h * 0.42
          : h * 0.49;
  if (!macro) {
    ctx.save();
    ctx.translate(cx, cy + scale * (fan ? 0.73 : 0.95));
    ctx.scale(scale, scale * 0.115);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, "#37221b35");
    shadow.addColorStop(0.54, "#49342916");
    shadow.addColorStop(1, "#45352800");
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  sculpture(ctx, phase, p, ink);
  ctx.restore();
  if (macro) {
    const shade = ctx.createLinearGradient(0, h * 0.4, 0, h);
    shade.addColorStop(0, "#0e070300");
    shade.addColorStop(1, "#1a0601a8");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }
  const fg = macro ? "white" : "#191919";
  const pad = w * 0.055;
  const text = (heading || copy).trim();
  const middle = end || tall || square;
  const x = middle ? w / 2 : pad;
  const y = end ? h * 0.7 : macro || tall || square ? h * 0.837 : h * 0.56;
  const appear = smooth((p - (end ? 0.25 : 0)) / 0.29);
  const leave = end ? 0 : smooth((p - 0.82) / 0.18);
  const size = unit * min(1.25, max(0.65, textScale)) * (end ? 0.169 : macro ? 0.171 : 0.152);
  const maxWidth = w * (middle ? 0.88 : macro ? 0.76 : 0.38);
  ctx.save();
  ctx.fillStyle = fg;
  ctx.font = "535 " + size + "px VibeSans";
  ctx.textAlign = middle ? "center" : "left";
  ctx.letterSpacing = -0.072 * size + "px";
  const fit = min(1, maxWidth / max(1, ctx.measureText(text).width));
  ctx.translate(x, y);
  ctx.scale(fit, fit);
  ctx.beginPath();
  ctx.rect(-w / fit, -size, (w * 2) / fit, size * 1.23);
  ctx.clip();
  ctx.fillText(text, 0, size * (1.35 * (1 - appear) - 1.25 * leave));
  ctx.restore();
  if (macro) return;
  const small = unit * 0.023;
  ctx.fillStyle = fg;
  ctx.font = "530 " + small + "px VibeSans";
  ctx.save();
  ctx.translate(pad, h * 0.078);
  const logoSize = min(1.5, max(0.65, brandScale));
  ctx.scale(logoSize, logoSize);
  ctx.fillText(brand?.trim() || (end ? "VF" : "VibeFrames"), 0, 0, (w * 0.42) / logoSize);
  ctx.restore();
  ctx.textAlign = "right";
  ctx.fillText("Motion study   /   " + number, w - pad, h * 0.078);
  ctx.textAlign = "left";
  ctx.fillText(caption, pad, h * 0.935);
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = i <= p * 31 ? ink : "#aaa9a6";
    const len = unit * (i % 8 === 0 ? 0.021 : 0.013);
    ctx.fillRect(w - pad - (32 - i) * unit * 0.009, h * 0.935 - len, unit * 0.0032, len);
  }
}
