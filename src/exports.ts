import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { initCfbdClient } from "./cfbd-client.js";
import { registerAdvancedStatsTool } from "./tools/advanced-stats.js";
import { registerBoxScoreTool } from "./tools/box-score.js";
import { registerBuildGlossaryTool } from "./tools/build-glossary.js";
import { registerConferenceRatingsTool } from "./tools/conference-ratings.js";
import { registerGamesTool } from "./tools/games.js";
import { registerHeadToHeadTool } from "./tools/head-to-head.js";
import { registerRatingsTool } from "./tools/ratings.js";
import { registerResources } from "./resources.js";
import { registerSeasonAdvancedTool } from "./tools/season-advanced.js";
import { registerSeasonRecordsTool } from "./tools/season-records.js";
import { registerSeasonStatsTool } from "./tools/season-stats.js";
import { registerStatusTool } from "./tools/status.js";

/**
 * Register all cfb-stats-mcp tools and resources on the given server.
 * Calls initCfbdClient() first (non-fatal if CFBD_API_KEY is absent).
 */
export function registerAll(server: McpServer): void {
  initCfbdClient();
  registerStatusTool(server);
  registerGamesTool(server);
  registerBoxScoreTool(server);
  registerAdvancedStatsTool(server);
  registerSeasonRecordsTool(server);
  registerRatingsTool(server);
  registerConferenceRatingsTool(server);
  registerHeadToHeadTool(server);
  registerSeasonStatsTool(server);
  registerSeasonAdvancedTool(server);
  registerBuildGlossaryTool(server);
  registerResources(server);
}
