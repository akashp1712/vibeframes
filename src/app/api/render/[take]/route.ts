import { join } from "node:path";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { checkTake, takeDir } from "../../../../quality/takes";

type Params = { params: Promise<{ take: string }> };
export const runtime = "nodejs";
async function movie(path: string, master: boolean) {
  const { size } = await stat(path);
  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(size),
      "Cache-Control": "private, no-store",
      "Content-Disposition": master
        ? 'attachment; filename="VibeFrames-master.mp4"'
        : 'inline; filename="VibeFrames-draft.mp4"',
    },
  });
}
export async function GET(_req: Request, { params }: Params) {
  try {
    return await movie(join(takeDir((await params).take), "draft.mp4"), false);
  } catch {
    return new Response(null, { status: 404 });
  }
}
export async function POST(req: Request, { params }: Params) {
  try {
    const { file, verdict } = await checkTake((await params).take, await req.json());
    if (!verdict.approved)
      return Response.json({ error: verdict.blockers.join(" ") }, { status: 422 });
    return await movie(file, true);
  } catch {
    return Response.json(
      { error: "Take unavailable or changed. Render a fresh draft." },
      { status: 409 },
    );
  }
}
