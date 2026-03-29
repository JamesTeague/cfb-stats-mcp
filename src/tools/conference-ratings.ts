import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSp, getConferenceSp, type TeamSP, type ConferenceSP } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import {
  formatConferenceTeams,
  formatConferenceAggregate,
} from "../formatters/conference-ratings-formatter.js";
import { logger } from "../logger.js";

// See games.ts for why `as any` is needed on inputSchema.
const inputSchema = {
  conference: z
    .string()
    .describe("Conference name (e.g. 'SEC', 'Big Ten', 'ACC', 'Big 12')"),
  year: z
    .number()
    .optional()
    .describe("Season year (e.g. 2024) — defaults to current season"),
  view: z
    .enum(["teams", "conference"])
    .optional()
    .describe(
      "'teams' = individual team SP+ rankings (default), 'conference' = aggregate conference rating",
    ),
};

interface ConferenceRatingsInput {
  conference: string;
  year?: number;
  view?: "teams" | "conference";
}

export function registerConferenceRatingsTool(server: McpServer): void {
  server.registerTool(
    "cfbd_conference_ratings",
    {
      title: "Conference SP+ Ratings",
      description:
        "Get SP+ ratings for a conference. 'teams' view ranks all conference teams by SP+ overall (default). 'conference' view shows aggregate conference-level rating. Use for comparing teams within a conference or evaluating overall conference strength.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: ConferenceRatingsInput) => {
      const year = args.year ?? new Date().getFullYear();
      const view = args.view ?? "teams";

      try {
        if (view === "conference") {
          const data = await cachedFetch<ConferenceSP[]>(
            "getConferenceSp",
            { year },
            () => getConferenceSp({ query: { year } }),
          );

          const formatted = formatConferenceAggregate(
            data,
            args.conference,
            year,
          );
          logger.info("cfbd_conference_ratings tool invoked", {
            conference: args.conference,
            year,
            view,
            resultCount: data.length,
          });

          return {
            content: [{ type: "text" as const, text: formatted }],
          };
        }

        // CRITICAL: getSp does NOT support conference filter.
        // Fetch ALL teams by year, filter client-side.
        const data = await cachedFetch<TeamSP[]>(
          "getSp",
          { year }, // cache key uses year only -- intentional
          () => getSp({ query: { year } }),
        );

        const filtered = data.filter(
          (t) =>
            t.conference?.toLowerCase() === args.conference.toLowerCase(),
        );

        const formatted = formatConferenceTeams(
          filtered,
          args.conference,
          year,
        );
        logger.info("cfbd_conference_ratings tool invoked", {
          conference: args.conference,
          year,
          view,
          totalTeams: data.length,
          filteredTeams: filtered.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch conference ratings: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_conference_ratings tool error", {
          conference: args.conference,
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
