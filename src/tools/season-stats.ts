import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getTeamStats, type TeamStat } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatSeasonStats } from "../formatters/season-stats-formatter.js";
import { logger } from "../logger.js";

// See games.ts for why `as any` is needed on inputSchema.
const inputSchema = {
  team: z
    .string()
    .describe("Team school name (e.g. 'Alabama', 'Ohio State')"),
  year: z
    .number()
    .optional()
    .describe("Season year (e.g. 2024) — defaults to current season"),
  startWeek: z
    .number()
    .optional()
    .describe(
      "Start week for filtering (e.g. 5) — omit for full season",
    ),
  endWeek: z
    .number()
    .optional()
    .describe(
      "End week for filtering (e.g. 10) — omit for full season",
    ),
};

interface SeasonStatsInput {
  team: string;
  year?: number;
  startWeek?: number;
  endWeek?: number;
}

export function registerSeasonStatsTool(server: McpServer): void {
  server.registerTool(
    "cfbd_season_stats",
    {
      title: "Season Statistics",
      description:
        "Get season-wide traditional stat aggregates (yards, turnovers, 3rd down, completions, etc.) for a team. Returns totals/averages organized by category. Use startWeek/endWeek to filter to a specific week range for trend analysis.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: SeasonStatsInput) => {
      const year = args.year ?? new Date().getFullYear();
      const params: Record<string, unknown> = {
        year,
        team: args.team,
      };
      if (args.startWeek != null) params.startWeek = args.startWeek;
      if (args.endWeek != null) params.endWeek = args.endWeek;

      try {
        const stats = await cachedFetch<TeamStat[]>(
          "getTeamStats",
          params,
          () =>
            getTeamStats({
              query: {
                year,
                team: args.team,
                startWeek: args.startWeek,
                endWeek: args.endWeek,
              },
            }),
        );

        const formatted = formatSeasonStats(
          stats,
          args.team,
          year,
          args.startWeek,
          args.endWeek,
        );
        logger.info("cfbd_season_stats tool invoked", {
          team: args.team,
          year,
          startWeek: args.startWeek,
          endWeek: args.endWeek,
          statCount: stats.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch season stats: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_season_stats tool error", {
          team: args.team,
          year,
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
