import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useId } from "react";

const cream = "#f1eede",
  black = "#151615",
  orange = "#ff522c";
const ease = (v: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3);
type Shot = "camera" | "mechanism" | "drag" | "freeze" | "contact";
type Props = { shot?: Shot; heading?: string; total: number };
const marks = Array.from({ length: 96 }, (_, i) => i);
const mono = '"DejaVu Sans Mono", monospace';
const sans = '"Arial", sans-serif';

function Lens({ time, opened }: { time: number; opened: number }) {
  const uid = useId().replace(/:/g, "");
  const id = (s: string) => uid + s;
  const paint = (s: string) => "url(#" + id(s) + ")";
  return (
    <svg viewBox="-240 -240 480 480" width="100%" height="100%">
      <defs>
        <linearGradient
          id={id("rim")}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
          gradientUnits="objectBoundingBox"
          gradientTransform="rotate(30 .5 .5)"
        >
          {["#e2e3d9", "#656964", "#daddd5", "#242724", "#939791", "#373a36", "#e8e8df"].map(
            (v, i) => (
              <stop key={i} offset={i / 6} stopColor={v} />
            ),
          )}
        </linearGradient>
        <radialGradient id={id("glass")} cx=".36" cy=".3" r=".85">
          <stop stopColor="#d9e9cd" />
          <stop offset=".15" stopColor="#45696b" />
          <stop offset=".36" stopColor="#142e35" />
          <stop offset=".62" stopColor="#0b1416" />
          <stop offset=".84" stopColor="#444e38" />
          <stop offset="1" stopColor="#131613" />
        </radialGradient>
        <linearGradient id={id("blade")}>
          <stop stopColor="#747670" />
          <stop offset=".28" stopColor="#30332e" />
          <stop offset=".81" stopColor="#151815" />
          <stop offset="1" stopColor="#484b45" />
        </linearGradient>
        <clipPath id={id("well")}>
          <circle r="141" />
        </clipPath>
        <path id={id("track")} d="M-168,0a168,168 0 1,1 336,0a168,168 0 1,1 -336,0" />
      </defs>
      <circle r="224" fill={paint("rim")} />
      <circle r="217" fill="#242724" />
      <g transform={`rotate(${time * 6})`}>
        {marks.map((i) => (
          <line
            key={i}
            x1="0"
            y1="-217"
            x2="0"
            y2="-202"
            transform={`rotate(${i * 3.75})`}
            stroke={i % 2 ? "#999c92" : "#51564f"}
            strokeWidth="4.1"
          />
        ))}
      </g>
      <circle r="199" fill={paint("rim")} />
      <circle r="194" fill="#1b1d1a" />
      <text fill="#d5d5c7" fontFamily={mono} letterSpacing="3.5" fontSize="12">
        <textPath href={"#" + id("track")} startOffset="0%">
          VIBEFRAMES OPTICS　 •　 50 mm　 1:1.8　　　VF / 001　　　 MADE OF LIGHT　 •　{" "}
        </textPath>
      </text>
      <circle r="155" fill="#080a09" stroke="#555a50" strokeWidth="3" />
      <circle r="141" fill={paint("glass")} />
      <g clipPath={paint("well")} transform={`rotate(${-15 + time * 2})`}>
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 45}) translate(0 ${-opened * 93})`}
            d="M-168 -154 L75 -154 Q85 -70 19 -14 L-9 0 Q-96 -34 -168 -154Z"
            stroke="#a3a599"
            strokeWidth=".8"
            fill={paint("blade")}
          />
        ))}
      </g>
      <g transform="rotate(-32)" opacity=".7">
        <ellipse cx="28" cy="-39" rx="35" ry="7" fill="#c4d8bd" />
        <ellipse cx="39" cy="-27" rx="14" ry="3" fill="#b0d9cb" />
      </g>
      <circle cx="0" cy="-185" r="4" fill={orange} />
    </svg>
  );
}

const media = (fast: boolean) =>
  staticFile("films/shutter/" + (fast ? "drop.webp" : "street.webp"));
export function ShutterStudy({ shot = "camera", heading, total }: Props) {
  const f = useCurrentFrame(),
    { width: w, height: h, fps } = useVideoConfig(),
    t = f / fps,
    p = f / Math.max(1, total - 1);
  const vertical = h > w,
    unit = Math.min(w, h) / 900,
    photographic = shot === "drag" || shot === "freeze",
    fast = shot === "freeze";
  const dark = photographic || shot === "mechanism";
  const name =
    heading ||
    {
      camera: "Shutter.",
      mechanism: "OPEN",
      drag: "Drag time.",
      freeze: "Stop time.",
      contact: "Different time.",
    }[shot];
  const type = (size: number, tracking = -0.075) => ({
    fontFamily: sans,
    fontWeight: 800,
    fontSize: size * unit,
    letterSpacing: tracking + "em",
    lineHeight: 0.89,
  });
  const micro = { fontFamily: mono, fontSize: 17 * unit, letterSpacing: ".12em", fontWeight: 600 };
  const caption = {
    position: "absolute" as const,
    left: "5%",
    right: "5%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    ...micro,
  };
  const lensSize = (vertical ? 0.9 : 0.82) * Math.min(w, h);
  return (
    <AbsoluteFill
      style={{ background: dark ? black : cream, color: dark ? cream : black, overflow: "hidden" }}
    >
      {shot === "camera" && (
        <>
          <div
            style={{
              position: "absolute",
              left: "5%",
              top: vertical ? "17%" : "31%",
              ...type(name === "Shutter." ? (vertical ? 155 : 192) : Math.min(vertical ? 155 : 192, (vertical ? 800 : 760) / Math.max(1, name.length * 0.72))),
              maxWidth: vertical ? "90%" : "46%",
              transform: `translateX(${(1 - ease(t * 3)) * -36}px)`,
            }}
          >
            {name}
          </div>
          <div
            style={{
              position: "absolute",
              left: vertical ? "50%" : "72%",
              top: vertical ? "59%" : "50%",
              width: lensSize,
              height: lensSize,
              transform: `translate(-50%,-50%) perspective(1400px) rotateY(${-25 + 12 * p}deg) rotateZ(${-17 + 13 * p}deg)`,
              filter: "drop-shadow(14px 27px 11px #17190f55)",
            }}
          >
            <Lens time={t} opened={0.65 + 0.15 * Math.sin(t * 2)} />
          </div>
          <div
            style={{
              position: "absolute",
              left: "5.5%",
              top: vertical ? "32%" : "58%",
              fontFamily: "Georgia, serif",
              fontStyle: "italic",
              fontSize: 44 * unit,
            }}
          >
            A study in exposure.
          </div>
        </>
      )}
      {shot === "mechanism" && (
        <>
          <div
            style={{
              position: "absolute",
              width: lensSize * 1.9,
              height: lensSize * 1.9,
              left: "48%",
              top: "50%",
              transform: `translate(-50%,-50%) scale(${1 + 0.23 * p}) rotate(${10 * p}deg)`,
            }}
          >
            <Lens time={t} opened={ease(t * 1.35)} />
          </div>
          <div
            style={{ position: "absolute", left: "5%", bottom: "17%", ...type(144), color: orange }}
          >
            {name}
          </div>
        </>
      )}
      {photographic && (
        <>
          <Img
            src={media(fast)}
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: fast ? "60% center" : "center",
              transform: `scale(${fast ? 1.18 - 0.13 * ease(p) : 1.02 + 0.1 * p}) translateX(${fast ? 0 : -1.4 * p}%)`,
            }}
          />
          <AbsoluteFill
            style={{ background: "linear-gradient(0deg, #050605b8,transparent 50%,#03040356)" }}
          />
          <div
            style={{
              position: "absolute",
              left: "5%",
              bottom: "18%",
              ...type(vertical ? 92 : 139),
              overflow: "hidden",
            }}
          >
            <div style={{ transform: `translateY(${(1 - ease(t * 2.2)) * 100}%)` }}>{name}</div>
          </div>
          <div
            style={{
              position: "absolute",
              right: "5%",
              top: "18%",
              textAlign: "right",
              ...type(vertical ? 51 : 73, -0.065),
            }}
          >
            {fast ? "1/2000" : "2.0"}
            <span
              style={{
                fontFamily: "Georgia, serif",
                fontStyle: "italic",
                fontWeight: 400,
                fontSize: 30 * unit,
              }}
            >
              {" "}
              s
            </span>
          </div>
          <div style={{ position: "absolute", inset: "42% 45%", border: "1px solid #f1eede88" }} />
          <AbsoluteFill style={{ background: cream, opacity: 0.75 * (1 - ease(f / 6)) }} />
        </>
      )}
      {shot === "contact" && (
        <>
          <div
            style={{ position: "absolute", left: "5%", top: "19%", ...type(vertical ? 86 : 107) }}
          >
            Same city.
            <br />
            <i style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>{name}</i>
          </div>
          <div
            style={{
              position: "absolute",
              left: vertical ? "8%" : "41%",
              top: vertical ? "53%" : "30%",
              width: vertical ? "106%" : "72%",
              height: vertical ? "25%" : "40%",
              display: "flex",
              gap: 9 * unit,
              padding: `${28 * unit}px ${12 * unit}px`,
              background: "#252621",
              transform: `rotate(-8deg) translateX(${(1 - ease(t * 1.6)) * 26 - 3 * p}%)`,
              boxShadow: "0 14px 28px #25262138",
            }}
          >
            {[false, true].map((v) => (
              <Img
                key={String(v)}
                src={media(v)}
                style={{ width: "49%", height: "100%", objectFit: "cover" }}
              />
            ))}
            {[4, 93].map((y) => (
              <div
                key={y}
                style={{
                  position: "absolute",
                  left: "1%",
                  width: "98%",
                  top: y + "%",
                  height: 8 * unit,
                  background: `repeating-linear-gradient(90deg,${cream} 0 ${14 * unit}px, transparent ${14 * unit}px ${36 * unit}px)`,
                }}
              />
            ))}
          </div>
        </>
      )}
      <div style={{ ...caption, top: "6%" }}>
        <span>VF　/　MOTION DEPT.</span>
        <span>EXPOSURE STUDIES　01</span>
      </div>
      <div style={{ ...caption, bottom: "6%" }}>
        <span>
          <span style={{ color: orange }}>●</span>　
          {
            {
              camera: "FIELD NOTES",
              mechanism: "LEAF SHUTTER",
              drag: "LONG EXPOSURE",
              freeze: "SHORT EXPOSURE",
              contact: "VIBEFRAMES",
            }[shot]
          }
        </span>
        <span>
          {{ camera: "01", mechanism: "02", drag: "03", freeze: "04", contact: "05" }[shot]} / 05
        </span>
      </div>
    </AbsoluteFill>
  );
}
