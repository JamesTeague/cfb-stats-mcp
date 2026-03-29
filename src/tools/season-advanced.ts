import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getAdjustedTeamSeasonStats,
  getAdvancedSeasonStats,
  getPredictedPointsAddedByTeam,
  type AdjustedTeamMetrics,
  type AdvancedSeasonStat,
  type TeamSeasonPredictedPointsAdded,
} from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatSeasonAdvanced } from "../formatters/season-advanced-formatter.js";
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
      "Start week for filtering (e.g. 5). Note: only raw PPA/success rate/havoc data is filtered — EPA and PPA-by-down are always full season.",
    ),
  endWeek: z
    .number()
    .optional()
    .describe(
      "End week for filtering (e.g. 10). Note: only raw PPA/success rate/havoc data is filtered — EPA and PPA-by-down are always full season.",
    ),
  includeGarbageTime: z
    .boolean()
    .optional()
    .describe(
      "Include garbage time plays (default: false, garbage time excluded)",
    ),
};

interface SeasonAdvancedInput {
  team: string;
  year?: number;
  startWeek?: number;
  endWeek?: number;
  includeGarbageTime?: boolean;
}

export function registerSeasonAdvancedTool(server: McpServer): void {
  server.registerTool(
    "cfbd_season_advanced",
    {
      title: "Advanced Season Analytics",
      description:
        "Get season-wide advanced analytics for a team: EPA (opponent-adjusted efficiency), PPA (raw predicted points), success rate, havoc, explosiveness, rushing detail, and PPA by down. Garbage time excluded by default. Week range filters raw stats only — EPA and PPA-by-down are always full season.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: SeasonAdvancedInput) => {
      const year = args.year ?? new Date().getFullYear();
      // Garbage time polarity mapping (CONTEXT.md decision #3)
      const excludeGarbageTime =
        args.includeGarbageTime === true ? false : true;
      const hasWeekRange =
        args.startWeek != null || args.endWeek != null;

      try {
        const [adjustedAll, advancedAll, ppaAll] = await Promise.all([
          // Source 1: EPA — NO week range, NO garbage time param
          cachedFetch<AdjustedTeamMetrics[]>(
            "getAdjustedTeamSeasonStats",
            { year, team: args.team },
            () =>
              getAdjustedTeamSeasonStats({
                query: { year, team: args.team },
              }),
          ),
          // Source 2: Raw PPA/success/havoc — supports week range AND garbage time
          cachedFetch<AdvancedSeasonStat[]>(
            "getAdvancedSeasonStats",
            {
              year,
              team: args.team,
              excludeGarbageTime,
              startWeek: args.startWeek,
              endWeek: args.endWeek,
            },
            () =>
              getAdvancedSeasonStats({
                query: {
                  year,
                  team: args.team,
                  excludeGarbageTime,
                  startWeek: args.startWeek,
                  endWeek: args.endWeek,
                },
              }),
          ),
          // Source 3: PPA by down — NO week range, supports garbage time
          cachedFetch<TeamSeasonPredictedPointsAdded[]>(
            "getPredictedPointsAddedByTeam",
            { year, team: args.team, excludeGarbageTime },
            () =>
              getPredictedPointsAddedByTeam({
                query: {
                  year,
                  team: args.team,
                  excludeGarbageTime,
                },
              }),
          ),
        ]);

        const teamLower = args.team.toLowerCase();
        const adjusted = adjustedAll.find(
          (r) => r.team.toLowerCase() === teamLower,
        );
        const advanced = advancedAll.find(
          (r) => r.team.toLowerCase() === teamLower,
        );
        const ppa = ppaAll.find(
          (r) => r.team.toLowerCase() === teamLower,
        );

        const formatted = formatSeasonAdvanced(
          adjusted,
          advanced,
          ppa,
          args.team,
          year,
          hasWeekRange,
        );
        logger.info("cfbd_season_advanced tool invoked", {
          team: args.team,
          year,
          startWeek: args.startWeek,
          endWeek: args.endWeek,
          includeGarbageTime: args.includeGarbageTime,
          hasAdjusted: !!adjusted,
          hasAdvanced: !!advanced,
          hasPpa: !!ppa,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch advanced season stats: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_season_advanced tool error", {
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
