/**
 * Director modes share one Mastra factory.
 * Studio stages constrained changes. Full sessions have the composition toolset.
 */
import { Agent, type ToolsInput } from "@mastra/core/agent";
import type { AgentControllerMode } from "@mastra/core/agent-controller";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { HARNESS_CONFIG } from "../config";
import { DIRECTOR_PROMPT } from "./prompt";
import { createDirectorTools } from "./tools";

/** Select the AI SDK provider from the model ID, without a second env flag. */
export function directorModel(modelId = HARNESS_CONFIG.defaultModel) {
  if (modelId.startsWith("claude-")) return anthropic(modelId);
  return openai(modelId);
}

export function createDirectorMode(studio?: {
  model: ReturnType<typeof import("./studio").selectModel>;
  instructions: string;
  tools: ToolsInput;
}): AgentControllerMode {
  return {
    id: "director",
    name: "Director",
    metadata: { default: true },
    agent: new Agent({
      id: "vibeframes-director",
      name: "VibeFrames Director",
      instructions: studio?.instructions ?? DIRECTOR_PROMPT,
      tools: studio?.tools ?? {
        ...createDirectorTools(),
        ...(process.env.VIBEFRAMES_WEB_SEARCH === "1"
          ? {
              web_search: HARNESS_CONFIG.defaultModel.startsWith("claude-")
                ? {
                    type: "provider-defined" as const,
                    id: "anthropic.web_search_20250305",
                    name: "web_search",
                    args: { maxUses: 3 },
                  }
                : {
                    type: "provider-defined" as const,
                    id: "openai.web_search",
                    name: "web_search",
                    args: { searchContextSize: "low" },
                  },
            }
          : {}),
      },
      model: studio?.model ?? directorModel(),
    }),
  };
}
