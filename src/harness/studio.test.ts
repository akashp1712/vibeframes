import { it, expect, vi } from "vitest";
import { direct } from "./director/studio";
import {
  applyProposal,
  project,
  studies,
  compilePrompt,
  localEdit,
  move,
  trim,
  exampleInfo,
  storyboard,
  modelFor,
} from "./studio";
import { emptyKit } from "./brand/schema";
import { preflight } from "../quality/policy";
const cut = studies.Offset;
const p = project(cut, { ...emptyKit, studio: exampleInfo });
const id = cut.clips[0].id;
const settings = {
  provider: "OpenAI" as const,
  key: "only-fixture",
  model: "main-id",
  fast: "fast-id",
};
const proposal = { reason: "Set a specific time", changes: [{ id, heading: "2:13 AM." }] };
it("uses deterministic tools without mutating the project", () => {
  expect(
    localEdit(cut, "Use cobalt ink")?.clips.every((s) => s.props.accent === exampleInfo.color),
  ).toBe(true);
  expect(localEdit(cut, 'Change title to "Hello"', id)?.clips[0].props.heading).toBe("Hello");
  expect(localEdit(cut, "Make the title smaller", id)?.clips[0].props.scale).toBe(0.9);
  expect(localEdit(cut, "Make the logo smaller", id)?.clips[0].props.brandScale).toBe(0.85);
  expect(localEdit(cut, "Rewrite everything")).toBeUndefined();
  expect(localEdit(cut, "Use cobalt and change my headline")).toBeUndefined();
  expect(() => localEdit(cut, "Use a dissolve", id)).toThrow();
  expect(cut.clips[0].props.heading).toBe("One frame.");
});
it("keeps scoring and timing intact through edits", () => {
  const board = storyboard(cut, exampleInfo);
  const changed = move(trim(board, 1, 900), 2, 0);
  expect(changed.clips[0].durationInFrames).toBe(15);
  expect(changed.clips.at(-1)?.from).toBe(270);
  expect(changed.narration).toEqual(cut.narration);
  expect(preflight(changed)).toEqual([]);
  expect(() => storyboard(cut, { ...exampleInfo, brief: "Open ended" })).toThrow();
});
it("compiles one shot and rejects off-scope or arbitrary mutations", () => {
  const prompt = compilePrompt(p, "Polish it", id);
  expect(prompt).toContain("Evercall");
  expect(prompt).not.toContain(cut.clips[1].id);
  expect(() => applyProposal(cut, proposal, cut.clips[1].id)).toThrow();
  expect(() => applyProposal(cut, { ...proposal, changes: [{ id, asset: "x" }] })).toThrow();
  expect(() =>
    applyProposal(cut, { ...proposal, changes: [{ id, heading: "a".repeat(25) }] }),
  ).toThrow();
  expect(modelFor(settings, id, true)).toBe("main-id");
});
it("runs the Mastra Director against one offline tool-calling response", async () => {
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const request = JSON.parse(String(init?.body));
    expect(request.model).toBe("fast-id");
    expect(JSON.stringify(request)).not.toContain(settings.key);
    expect(request.tools.map((t: { function: { name: string } }) => t.function.name)).toEqual([
      "propose_edits",
    ]);
    return Response.json({
      id: "test-1",
      model: "fast-id",
      object: "chat.completion",
      created: 1,
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: "call-1",
                type: "function",
                function: { name: "propose_edits", arguments: JSON.stringify(proposal) },
              },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
      usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 },
    });
  });
  const result = await direct(
    { project: p, projectId: "sampleid", id, note: "Set the time", settings },
    transport,
  );
  expect(transport).toHaveBeenCalledTimes(1);
  expect(result.proposal).toEqual(proposal);
  expect(result.tokens).toBe(30);
  expect(cut.clips[0].props.heading).toBe("One frame.");
}, 20000);

it("keeps reference images and review frames in order for the creative model", async () => {
  const image = "data:image/jpeg;base64,/9j/AA==";
  const second = "data:image/jpeg;base64,/9j/Ag==";
  const request = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const data = JSON.parse(String(init?.body));
    expect(data.model).toBe(settings.model);
    expect(
      data.messages
        .at(-1)
        .content.slice(1)
        .map((part: { image_url: { url: string } }) => part.image_url.url),
    ).toEqual([image, second]);
    return Response.json({
      id: "fixture",
      model: settings.model,
      object: "chat.completion",
      created: 1,
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: "call",
                type: "function",
                function: { name: "propose_edits", arguments: JSON.stringify(proposal) },
              },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
    });
  });
  const result = await direct(
    {
      project: { ...p, kit: { ...p.kit, references: [{ filename: "test.jpg", data: image }] } },
      projectId: "visiontest",
      id,
      note: "Review",
      settings,
      frames: [second],
    },
    request,
  );
  expect(result.proposal).toEqual(proposal);
  expect(request).toHaveBeenCalledTimes(1);
}, 20000);
