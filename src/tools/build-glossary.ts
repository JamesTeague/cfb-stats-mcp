import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getRoster, type RosterPlayer, getCoaches, type Coach } from "cfbd";
import { cachedFetch } from "../cfbd-client.js";
import { logger } from "../logger.js";
import { footballGlossary as glossaryJson } from "../embedded-resources.js";

interface GlossaryFile {
  version: string;
  players: Record<string, string>;
  coaches: Record<string, string>;
  terms: Record<string, string>;
  schools: Record<string, string>;
}

export interface BuildGlossaryInput {
  teams?: string[];
  year?: number;
}

const inputSchema = {
  teams: z
    .array(z.string())
    .optional()
    .describe("Team names to fetch rosters for (e.g. ['Alabama', 'Auburn'])"),
  year: z
    .number()
    .optional()
    .describe("Season year (defaults to current year)"),
};

function loadStaticGlossary(): GlossaryFile {
  return JSON.parse(glossaryJson) as GlossaryFile;
}

function formatSection(
  title: string,
  entries: Record<string, string>,
): string {
  const lines = Object.entries(entries).map(
    ([key, value]) => `${key} -> ${value}`,
  );
  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n")}`;
}

function rosterToEntries(
  players: RosterPlayer[],
): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const p of players) {
    if (!p.firstName || !p.lastName) continue;
    const key = `${p.firstName} ${p.lastName}`.toLowerCase();
    const value = `${p.firstName} ${p.lastName}`;
    entries[key] = value;
  }
  return entries;
}

function coachesToEntries(
  coaches: Coach[],
  year: number,
): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const c of coaches) {
    if (!c.firstName || !c.lastName) continue;
    const matchesSeason = c.seasons?.some(
      (s) => s.year === year,
    );
    if (!matchesSeason) continue;
    const key = `${c.firstName} ${c.lastName}`.toLowerCase();
    const value = `${c.firstName} ${c.lastName}`;
    entries[key] = value;
  }
  return entries;
}

export async function buildGlossary(
  args: BuildGlossaryInput,
): Promise<string> {
  const glossary = loadStaticGlossary();
  const year = args.year ?? new Date().getFullYear();
  const teams = args.teams ?? [];

  const sections: string[] = [];

  // Static glossary sections
  const staticSection = [
    formatSection("Players", glossary.players),
    formatSection("Coaches", glossary.coaches),
    formatSection("Terms", glossary.terms),
    formatSection("Schools", glossary.schools),
  ]
    .filter((s) => s.length > 0)
    .join("\n\n");

  if (staticSection) {
    sections.push(`## Static Glossary\n\n${staticSection}`);
  }

  // Dynamic roster and coach data per team
  for (const team of teams) {
    try {
      const roster = await cachedFetch<RosterPlayer[]>(
        "getRoster",
        { team, year },
        () => getRoster({ query: { team, year } }),
      );
      const rosterEntries = rosterToEntries(roster);
      const rosterSection = formatSection(`Roster: ${team}`, rosterEntries);
      if (rosterSection) sections.push(rosterSection);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.warn("Failed to fetch roster", { team, year, error: msg });
      sections.push(
        `## Roster: ${team}\n\n_Warning: Failed to fetch roster data — ${msg}_`,
      );
    }

    try {
      const coaches = await cachedFetch<Coach[]>(
        "getCoaches",
        { team, year },
        () => getCoaches({ query: { team, year } }),
      );
      const coachEntries = coachesToEntries(coaches, year);
      const coachSection = formatSection(`Coaches: ${team}`, coachEntries);
      if (coachSection) sections.push(coachSection);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.warn("Failed to fetch coaches", { team, year, error: msg });
      sections.push(
        `## Coaches: ${team}\n\n_Warning: Failed to fetch coach data — ${msg}_`,
      );
    }
  }

  return sections.join("\n\n");
}

export function registerBuildGlossaryTool(server: McpServer): void {
  server.registerTool(
    "build_glossary",
    {
      title: "Build Correction Glossary",
      description:
        "Assembles a proper noun correction glossary from the static football " +
        "glossary and CFBD roster data for the specified teams. Returns formatted " +
        "correction pairs the agent uses during transcript correction.",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      inputSchema: inputSchema as any,
    },
    async (args: BuildGlossaryInput) => {
      try {
        const text = await buildGlossary(args);
        logger.info("build_glossary tool invoked", {
          teams: args.teams,
          year: args.year,
        });
        return {
          content: [{ type: "text" as const, text }],
        };
      } catch (error) {
        const message = `Failed to build glossary: ${error instanceof Error ? error.message : String(error)}`;
        logger.error("build_glossary tool error", { error: message });
        return {
          content: [{ type: "text" as const, text: message }],
          isError: true,
        };
      }
    },
  );
}
