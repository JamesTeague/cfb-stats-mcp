import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getGames, type Game, type SeasonType } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatGames } from "../formatters/game-formatter.js";
import { logger } from "../logger.js";

// Schema defined separately for readability. Type assertion needed because
// MCP SDK v1.27 resolves zod/v3 types from the hoisted zod v4 package,
// which are structurally identical but nominally distinct from the local
// zod v3 package's types. Runtime behavior is unaffected.
const inputSchema = {
  team: z
    .string()
    .describe(
      "Team school name (e.g. 'Alabama', 'Ohio State', 'Texas A&M')",
    ),
  year: z.number().describe("Season year (e.g. 2024)"),
  week: z
    .number()
    .optional()
    .describe("Week number - omit for full season"),
  seasonType: z
    .enum(["regular", "postseason", "both"])
    .optional()
    .describe("Season type filter - defaults to 'both' for full picture"),
};

interface GamesInput {
  team: string;
  year: number;
  week?: number;
  seasonType?: "regular" | "postseason" | "both";
}

export function registerGamesTool(server: McpServer): void {
  server.registerTool(
    "cfbd_games",
    {
      title: "Game Results",
      description:
        "Look up college football game results by team and season. Returns scores, dates, venues, and Elo ratings.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: GamesInput) => {
      const { team, year, week } = args;
      const resolvedSeasonType: SeasonType = args.seasonType ?? "both";

      try {
        const games = await cachedFetch<Game[]>(
          "getGames",
          { year, team, week, seasonType: resolvedSeasonType },
          () =>
            getGames({
              query: { year, team, week, seasonType: resolvedSeasonType },
            }),
        );

        const formatted = formatGames(games, team);
        logger.info("cfbd_games tool invoked", {
          team,
          year,
          week,
          seasonType: resolvedSeasonType,
          gameCount: games.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch games: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_games tool error", {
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
