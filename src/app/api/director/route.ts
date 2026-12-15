import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { isValidProjectId } from "../../../lib/project-id";
import { getComposition } from "../../../harness/composition/store";
import { loadBrandKit } from "../../../harness/brand/store";
import { Connection, project, freshBoard, type Project } from "../../../harness/studio";
import { direct } from "../../../harness/director/studio";
import { takeDir, type Take } from "../../../quality/takes";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { fingerprint, hashVideo } from "../../../quality/inspect";
import { DEFAULT_PALETTE } from "../../../remotion/palettes";
export const maxDuration = 75;
const input = z.object({
  newBoard: z.boolean().optional(),
  projectId: z.string().refine(isValidProjectId),
  settings: Connection,
  note: z.string().trim().min(1).max(1600),
  id: z.string().min(1).max(100).optional(),
  take: z
    .string()
    .regex(/^[a-f0-9]{32}$/)
    .optional(),
});
async function framesFor(p: Project, projectId: string, take: string, id?: string) {
  const dir = takeDir(take),
    file = join(dir, "draft.mp4");
  const stored: Take = JSON.parse(await readFile(join(dir, "take.json"), "utf8"));
  if (
    stored.projectId !== projectId ||
    stored.proof.fingerprint !==
      fingerprint(p.cut, await hashVideo(file), { palette: DEFAULT_PALETTE, brand: p.kit })
  )
    throw Error("Stale take");
  const shots = p.cut.clips.filter((s) => !id || s.id === id);
  if (!shots.length || shots.length > 8) throw Error("Review a single shot.");
  const frames: string[] = [];
  for (const s of shots) {
    const at = (s.from + Math.floor(s.durationInFrames / 2)) / p.cut.fps;
    const { stdout } = await promisify(execFile)(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-ss",
        String(at),
        "-i",
        file,
        "-frames:v",
        "1",
        "-vf",
        "scale=640:640:force_original_aspect_ratio=decrease",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "pipe:1",
      ],
      { encoding: "buffer", timeout: 5000 },
    );
    if (!stdout.length) throw Error("Missing frame");
    frames.push("data:image/jpeg;base64," + stdout.toString("base64"));
  }
  return frames;
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (
    !host ||
    !/^((localhost|127\.0\.0\.1|\[::1\])(:\d+)?)$/.test(host) ||
    !(origin === "http://" + host || origin === "https://" + host) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return Response.json({ error: "Open Studio on localhost to use your key." }, { status: 403 });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Check your model and direction." }, { status: 400 });
  const { projectId, take, id } = parsed.data;
  const p = project(getComposition(projectId), loadBrandKit(projectId));
  if (parsed.data.newBoard) p.cut = freshBoard(p);
  let frames: string[] = [];
  if (take) {
    try {
      frames = await framesFor(p, projectId, take, id);
    } catch {
      return Response.json(
        { error: "Render a fresh cut or select one shot for review." },
        { status: 409 },
      );
    }
  }
  try {
    const result = await direct({
      ...parsed.data,
      project: p,
      frames,
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(55000)]),
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      {
        error:
          "No valid proposal. Check your key, model ID, tool support and image support, then retry.",
      },
      { status: 422 },
    );
  }
}
