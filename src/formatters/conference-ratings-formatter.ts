import type { TeamSP, ConferenceSP } from "cfbd";

const SEPARATOR = "\u2500".repeat(40);
const RANK_COL = 3;
const TEAM_COL = 20;
const STAT_COL = 7;
const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 10;

function val(v: number | null | undefined, decimals = 1): string {
  return v != null ? v.toFixed(decimals) : "\u2014";
}

function row(label: string, value: string): string {
  return label.padEnd(LABEL_COL_WIDTH) + value.padStart(VALUE_COL_WIDTH);
}

function teamRow(
  rank: number,
  team: string,
  overall: number,
  offense: number,
  defense: number,
): string {
  return (
    String(rank).padStart(RANK_COL) +
    "  " +
    team.padEnd(TEAM_COL) +
    val(overall).padStart(STAT_COL) +
    val(offense).padStart(STAT_COL) +
    val(defense).padStart(STAT_COL)
  );
}

function tableHeader(): string {
  return (
    " ".repeat(RANK_COL) +
    "  " +
    "Team".padEnd(TEAM_COL) +
    "Ovr".padStart(STAT_COL) +
    "Off".padStart(STAT_COL) +
    "Def*".padStart(STAT_COL)
  );
}

export function formatConferenceTeams(
  teams: TeamSP[],
  conference: string,
  year: number,
): string {
  if (teams.length === 0) {
    return `No SP+ data found for ${conference} (${year}).`;
  }

  const sorted = [...teams].sort((a, b) => b.rating - a.rating);

  const lines: string[] = [];
  lines.push(`${conference} \u2014 ${year} SP+ Team Rankings`);
  lines.push(SEPARATOR);
  lines.push(tableHeader());

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    lines.push(
      teamRow(i + 1, t.team, t.rating, t.offense.rating, t.defense.rating),
    );
  }

  lines.push("");
  lines.push("* Defense: lower rating = better (opponent-adjusted)");

  return lines.join("\n");
}

export function formatConferenceAggregate(
  data: ConferenceSP[],
  conference: string,
  year: number,
): string {
  const entry = data.find(
    (d) => d.conference.toLowerCase() === conference.toLowerCase(),
  );

  if (!entry) {
    return `No conference SP+ data found for ${conference} (${year}).`;
  }

  const lines: string[] = [];
  lines.push(`${conference} \u2014 ${year} Conference SP+ Rating`);
  lines.push(SEPARATOR);
  lines.push(row("Overall", val(entry.rating)));
  lines.push(row("Offense", val(entry.offense.rating)));
  lines.push(row("Defense*", val(entry.defense.rating)));
  lines.push(row("Special Teams", val(entry.specialTeams.rating)));
  lines.push("");
  lines.push("* Defense: lower rating = better (opponent-adjusted)");

  return lines.join("\n");
}
