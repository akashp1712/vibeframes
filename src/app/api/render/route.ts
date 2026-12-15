import { rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { getComposition } from "@/harness/composition/store";
import { isValidProjectId } from "@/lib/project-id";
import { inspect, targetFor } from "@/quality/inspect";
import { contextFor, createTake, storeTake } from "@/quality/takes";

export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(req: Request) {
  const { projectId, paletteId } = await req.json();
  if (typeof projectId !== "string" || !isValidProjectId(projectId))
    return Response.json({ error: "Invalid project." }, { status: 400 });
  const composition = getComposition(projectId);
  const context = contextFor(projectId, paletteId);
  try {
    targetFor(composition);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Check the timeline." },
      { status: 422 },
    );
  }
  const { id, dir } = await createTake();
  try {
    const { renderMedia, selectComposition } = await import("@remotion/renderer");
    const serveUrl =
      process.env.VF_STUDIO_BUNDLE ||
      (await (
        await import("@remotion/bundler")
      ).bundle({ entryPoint: resolve("src/remotion/index.ts") }));
    const inputProps = { composition, palette: context.palette };
    const browserExecutable = process.env.CHROME_PATH;
    const comp = await selectComposition({
      browserExecutable,
      serveUrl,
      id: "VibeFrames",
      inputProps,
    });
    const file = join(dir, "draft.mp4");
    await renderMedia({
      browserExecutable,
      composition: comp,
      serveUrl,
      inputProps,
      outputLocation: file,
      codec: "h264",
      imageFormat: "png",
      crf: 15,
      concurrency: 3,
    });
    if (composition.delivery) {
      const { runPostProduction } = await import("@/harness/postprod");
      const post = await runPostProduction({
        input: file,
        outDir: dir,
        platform: composition.delivery.platform,
      });
      if (!post.ok || !post.finalPath) throw new Error(post.note || "Platform processing failed.");
      await rename(post.finalPath, file);
    }
    const proof = await inspect(composition, file, context);
    await storeTake(id, { projectId, paletteId: context.palette.id, proof });
    return Response.json({ id, proof }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    console.error("VibeFrames review render", error);
    return Response.json(
      {
        error:
          "Render or inspection failed. Check Chrome, FFmpeg, ffprobe and any platform pack on the server.",
      },
      { status: 500 },
    );
  }
}
