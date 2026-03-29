import { describe, it, expect, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// Mock all tool registration modules to avoid side effects
vi.mock("./tools/status.js", () => ({
  registerStatusTool: vi.fn(),
}));
vi.mock("./tools/games.js", () => ({
  registerGamesTool: vi.fn(),
}));
vi.mock("./tools/box-score.js", () => ({
  registerBoxScoreTool: vi.fn(),
}));
vi.mock("./tools/advanced-stats.js", () => ({
  registerAdvancedStatsTool: vi.fn(),
}));
vi.mock("./tools/season-records.js", () => ({
  registerSeasonRecordsTool: vi.fn(),
}));
vi.mock("./tools/ratings.js", () => ({
  registerRatingsTool: vi.fn(),
}));
vi.mock("./tools/conference-ratings.js", () => ({
  registerConferenceRatingsTool: vi.fn(),
}));
vi.mock("./tools/head-to-head.js", () => ({
  registerHeadToHeadTool: vi.fn(),
}));
vi.mock("./tools/season-stats.js", () => ({
  registerSeasonStatsTool: vi.fn(),
}));
vi.mock("./tools/season-advanced.js", () => ({
  registerSeasonAdvancedTool: vi.fn(),
}));
vi.mock("./tools/build-glossary.js", () => ({
  registerBuildGlossaryTool: vi.fn(),
}));
vi.mock("./resources.js", () => ({
  registerResources: vi.fn(),
}));
vi.mock("./cfbd-client.js", () => ({
  initCfbdClient: vi.fn(),
}));

describe("registerAll", () => {
  it("is exported from exports.ts", async () => {
    const { registerAll } = await import("./exports.js");
    expect(registerAll).toBeDefined();
    expect(typeof registerAll).toBe("function");
  });

  it("calls initCfbdClient and all 11 register*Tool functions plus registerResources", async () => {
    const { registerAll } = await import("./exports.js");
    const { initCfbdClient } = await import("./cfbd-client.js");
    const { registerStatusTool } = await import("./tools/status.js");
    const { registerGamesTool } = await import("./tools/games.js");
    const { registerBoxScoreTool } = await import("./tools/box-score.js");
    const { registerAdvancedStatsTool } = await import("./tools/advanced-stats.js");
    const { registerSeasonRecordsTool } = await import("./tools/season-records.js");
    const { registerRatingsTool } = await import("./tools/ratings.js");
    const { registerConferenceRatingsTool } = await import("./tools/conference-ratings.js");
    const { registerHeadToHeadTool } = await import("./tools/head-to-head.js");
    const { registerSeasonStatsTool } = await import("./tools/season-stats.js");
    const { registerSeasonAdvancedTool } = await import("./tools/season-advanced.js");
    const { registerBuildGlossaryTool } = await import("./tools/build-glossary.js");
    const { registerResources } = await import("./resources.js");

    const mockServer = {} as McpServer;
    registerAll(mockServer);

    expect(initCfbdClient).toHaveBeenCalled();
    expect(registerStatusTool).toHaveBeenCalledWith(mockServer);
    expect(registerGamesTool).toHaveBeenCalledWith(mockServer);
    expect(registerBoxScoreTool).toHaveBeenCalledWith(mockServer);
    expect(registerAdvancedStatsTool).toHaveBeenCalledWith(mockServer);
    expect(registerSeasonRecordsTool).toHaveBeenCalledWith(mockServer);
    expect(registerRatingsTool).toHaveBeenCalledWith(mockServer);
    expect(registerConferenceRatingsTool).toHaveBeenCalledWith(mockServer);
    expect(registerHeadToHeadTool).toHaveBeenCalledWith(mockServer);
    expect(registerSeasonStatsTool).toHaveBeenCalledWith(mockServer);
    expect(registerSeasonAdvancedTool).toHaveBeenCalledWith(mockServer);
    expect(registerBuildGlossaryTool).toHaveBeenCalledWith(mockServer);
    expect(registerResources).toHaveBeenCalledWith(mockServer);
  });
});
