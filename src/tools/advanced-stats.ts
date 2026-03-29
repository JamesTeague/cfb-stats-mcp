import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  getAdvancedGameStats,
  getGameHavocStats,
  type AdvancedGameStat,
  type GameHavocStats,
} from "cfbd";
import { z } from "zod";
import { cachedFetch } from "../cfbd-client.js";
import { formatAdvancedStats } from "../formatters/advanced-formatter.js";
import { logger } from "../logger.js";

// Schema defined separately for readability. Type assertion needed because
// MCP SDK v1.27 resolves zod/v3 types from the hoisted zod v4 package,
// which are structurally identical but nominally distinct from the local
// zod v3 package's types. Runtime behavior is unaffected.
const inputSchema = {
  team: z
    .string()
    .describe("Team school name (e.g. 'Alabama', 'Ohio State')"),
  year: z.number().describe("Season year (e.g. 2024)"),
  week: z
    .number()
    .optional()
    .describe("Week number — narrows to specific game(s)"),
  excludeGarbageTime: z
    .boolean()
    .optional()
    .describe(
      "Exclude garbage time plays from advanced stats — defaults to false",
    ),
};

interface AdvancedStatsInput {
  team: string;
  year: number;
  week?: number;
  excludeGarbageTime?: boolean;
}

export function registerAdvancedStatsTool(server: McpServer): void {
  server.registerTool(
    "cfbd_advanced_stats",
    {
      title: "Advanced Game Analytics",
      description:
        "Get advanced analytics (PPA, success rate, explosiveness, havoc) for a team's games. Combines efficiency metrics with defensive disruption rates.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: AdvancedStatsInput) => {
      const { team, year, week, excludeGarbageTime } = args;

      try {
        const [advanced, havoc] = await Promise.all([
          cachedFetch<AdvancedGameStat[]>(
            "getAdvancedGameStats",
            { year, team, week, excludeGarbageTime },
            () =>
              getAdvancedGameStats({
                query: { year, team, week, excludeGarbageTime },
              }),
          ),
          cachedFetch<GameHavocStats[]>(
            "getGameHavocStats",
            { year, team, week },
            () => getGameHavocStats({ query: { year, team, week } }),
          ),
        ]);

        const formatted = formatAdvancedStats(advanced, havoc, team);
        logger.info("cfbd_advanced_stats tool invoked", {
          team,
          year,
          week,
          excludeGarbageTime,
          advancedCount: advanced.length,
          havocCount: havoc.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch advanced stats: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_advanced_stats error", {
          team,
          year,
          week,
          error: message,
        });

        return {
          content: [{ type: "text" as const, text: message }],
          isError: true,
        };
      }
    },
  );
}
