import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getRecords, type TeamRecords } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { formatSeasonRecords } from "../formatters/season-records-formatter.js";
import { logger } from "../logger.js";

// See games.ts for why `as any` is needed on inputSchema.
const inputSchema = {
  team: z
    .string()
    .describe(
      "Team school name (e.g. 'Alabama', 'Ohio State', 'Texas A&M')",
    ),
  year: z
    .number()
    .optional()
    .describe(
      "Season year (e.g. 2024) — defaults to current season if omitted",
    ),
};

interface SeasonRecordsInput {
  team: string;
  year?: number;
}

export function registerSeasonRecordsTool(server: McpServer): void {
  server.registerTool(
    "cfbd_records",
    {
      title: "Season Records",
      description:
        "Get a team's season record with overall, conference, home/away, and postseason splits plus expected wins. Use once per team per season — returns all record breakdowns in a single call.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: SeasonRecordsInput) => {
      const year = args.year ?? new Date().getFullYear();
      const params = { year, team: args.team };

      try {
        const records = await cachedFetch<TeamRecords[]>(
          "getRecords",
          params,
          () => getRecords({ query: params }),
        );

        const formatted = formatSeasonRecords(records, args.team);
        logger.info("cfbd_records tool invoked", {
          team: args.team,
          year,
          recordCount: records.length,
        });

        return {
          content: [{ type: "text" as const, text: formatted }],
        };
      } catch (error) {
        const message = `Failed to fetch season records: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("cfbd_records tool error", {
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
