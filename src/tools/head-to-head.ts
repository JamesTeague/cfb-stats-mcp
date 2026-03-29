import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getMatchup, type Matchup } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatHeadToHead } from "../formatters/head-to-head-formatter.js";
import { logger } from "../logger.js";

// See games.ts for why `as any` is needed on inputSchema.
const inputSchema = {
  team1: z
    .string()
    .describe("First team school name (e.g. 'Alabama')"),
  team2: z
    .string()
    .describe("Second team school name (e.g. 'Auburn')"),
  startYear: z
    .number()
    .optional()
    .describe(
      "Start of year range filter (e.g. 2017) \u2014 omit for all-time series",
    ),
  endYear: z
    .number()
    .optional()
    .describe(
      "End of year range filter (e.g. 2024) \u2014 omit for all-time series",
    ),
};

interface HeadToHeadInput {
  team1: string;
  team2: string;
  startYear?: number;
  endYear?: number;
}

export function registerHeadToHeadTool(server: McpServer): void {
  server.registerTool(
    "cfbd_head_to_head",
    {
      title: "Head-to-Head Matchup History",
      description:
        "Get historical head-to-head series data between two teams. Shows all-time series record, last 10 and last 5 results, and venue breakdowns. Use startYear/endYear to scope to a coaching era or specific period.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: HeadToHeadInput) => {
      const queryParams: Record<string, unknown> = {
        team1: args.team1,
        team2: args.team2,
      };
      if (args.startYear != null) queryParams.minYear = args.startYear;
      if (args.endYear != null) queryParams.maxYear = args.endYear;

      try {
        const matchup = await cachedFetch<Matchup>(
          "getMatchup",
          queryParams,
          () =>
            getMatchup({
              query: {
                team1: args.team1,
                team2: args.team2,
                minYear: args.startYear,
                maxYear: args.endYear,
              },
            }),
        );

        const hasYearRange =
          args.startYear != null || args.endYear != null;
        const formatted = formatHeadToHead(
          matchup,
          args.team1,
          args.team2,
          hasYearRange,
        );

        logger.info("cfbd_head_to_head tool invoked", {
          team1: args.team1,
          team2: args.team2,
          startYear: args.startYear,
          endYear: args.endYear,
          gameCount: matchup.games.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch head-to-head data: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_head_to_head tool error", {
          team1: args.team1,
          team2: args.team2,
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
