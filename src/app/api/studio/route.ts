import { z } from "zod";
import { isValidProjectId } from "../../../lib/project-id";
import { CompositionSchema } from "../../../harness/composition/schema";
import { setComposition } from "../../../harness/composition/store";
import { BrandKitSchema } from "../../../harness/brand/schema";
import { persistBrandKit } from "../../../harness/brand/store";
import { preflight } from "../../../quality/policy";
import { totalFrames } from "../../../harness/composition/mutations";

const payload = z.object({
  projectId: z.string().refine(isValidProjectId),
  cut: CompositionSchema,
  kit: BrandKitSchema,
});
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const parsed = payload.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Check your project fields." }, { status: 400 });
  const { projectId, kit, cut } = parsed.data;
  const audio = cut.narration?.audio;
  const issue = preflight(cut)[0];
  if (
    issue ||
    cut.clips.length > 100 ||
    cut.width > 4096 ||
    cut.height > 4096 ||
    cut.fps > 60 ||
    totalFrames(cut) > cut.fps * 600 ||
    (audio !== undefined && !/^(?:[\w-]+\/)*[\w-]+\.(?:mp3|wav|m4a|aac|ogg)$/i.test(audio))
  )
    return Response.json(
      { error: issue || "Check your canvas, duration or audio path." },
      { status: 422 },
    );
  try {
    persistBrandKit(projectId, kit);
    setComposition(projectId, cut);
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Could not save to the project folder." }, { status: 500 });
  }
}
