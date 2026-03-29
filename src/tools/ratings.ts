import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getSp,
  getSrs,
  getElo,
  getFpi,
  type TeamSP,
  type TeamSRS,
  type TeamElo,
  type TeamFPI,
} from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatRatings } from "../formatters/ratings-formatter.js";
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
};

interface RatingsInput {
  team: string;
  year?: number;
}

export function registerRatingsTool(server: McpServer): void {
  server.registerTool(
    "cfbd_ratings",
    {
      title: "Team Ratings",
      description:
        "Get multi-system ratings (SP+, SRS, Elo, FPI) for a team. Shows headline numbers: overall rating and ranking, offense/defense breakdowns where available. Use for comparing a team across rating systems or getting a comprehensive strength assessment.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: RatingsInput) => {
      const year = args.year ?? new Date().getFullYear();

      try {
        const [spAll, srsAll, eloAll, fpiAll] = await Promise.all([
          cachedFetch<TeamSP[]>("getSp", { year }, () =>
            getSp({ query: { year } }),
          ),
          cachedFetch<TeamSRS[]>("getSrs", { year, team: args.team }, () =>
            getSrs({ query: { year, team: args.team } }),
          ),
          cachedFetch<TeamElo[]>("getElo", { year, team: args.team }, () =>
            getElo({ query: { year, team: args.team } }),
          ),
          cachedFetch<TeamFPI[]>("getFpi", { year, team: args.team }, () =>
            getFpi({ query: { year, team: args.team } }),
          ),
        ]);

        const teamLower = args.team.toLowerCase();
        const sp = spAll.find((r) => r.team.toLowerCase() === teamLower);
        const srs = srsAll.find((r) => r.team.toLowerCase() === teamLower);
        const elo = eloAll.find((r) => r.team.toLowerCase() === teamLower);
        const fpi = fpiAll.find((r) => r.team.toLowerCase() === teamLower);

        const formatted = formatRatings(sp, srs, elo, fpi, args.team, year);
        logger.info("cfbd_ratings tool invoked", {
          team: args.team,
          year,
          hasSp: !!sp,
          hasSrs: !!srs,
          hasElo: !!elo,
          hasFpi: !!fpi,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch team ratings: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_ratings tool error", {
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
