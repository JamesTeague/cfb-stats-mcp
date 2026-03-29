import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getGameTeamStats, type GameTeamStats } from "cfbd";
import { z } from "zod";
import { cachedFetch } from "../cfbd-client.js";
import { formatBoxScore } from "../formatters/box-score-formatter.js";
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
};

interface BoxScoreInput {
  team: string;
  year: number;
  week?: number;
}

export function registerBoxScoreTool(server: McpServer): void {
  server.registerTool(
    "cfbd_box_score",
    {
      title: "Box Score Stats",
      description:
        "Get traditional box score stats (yards, 3rd down efficiency, turnovers, time of possession) for a team's games",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: BoxScoreInput) => {
      const { team, year, week } = args;
      try {
        const stats = await cachedFetch<GameTeamStats[]>(
          "getGameTeamStats",
          { year, team, week },
          () => getGameTeamStats({ query: { year, team, week } }),
        );

        const formatted = formatBoxScore(stats, team);

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch box score: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_box_score error", {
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
