import type { TeamSP, TeamSRS, TeamElo, TeamFPI } from "cfbd";

const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 10;

function rankStr(r: number | null | undefined): string {
  return r != null ? `#${r}` : "\u2014";
}

function val(v: number | null | undefined, decimals = 1): string {
  return v != null ? v.toFixed(decimals) : "\u2014";
}

function row(label: string, value: string, rank: string): string {
  return (
    label.padEnd(LABEL_COL_WIDTH) +
    value.padStart(VALUE_COL_WIDTH) +
    rank.padStart(VALUE_COL_WIDTH)
  );
}

function formatSpSection(sp: TeamSP): string[] {
  const lines: string[] = [];
  lines.push("SP+ Ratings");
  lines.push("\u2500".repeat(40));
  lines.push(row("Overall", val(sp.rating), rankStr(sp.ranking)));
  lines.push(row("Offense", val(sp.offense.rating), rankStr(sp.offense.ranking)));
  lines.push(row("Defense*", val(sp.defense.rating), rankStr(sp.defense.ranking)));
  lines.push(
    row("Special Teams", val(sp.specialTeams.rating), "\u2014"),
  );
  return lines;
}

function formatSrsSection(srs: TeamSRS): string[] {
  const lines: string[] = [];
  lines.push("SRS");
  lines.push("\u2500".repeat(40));
  lines.push(row("Rating", val(srs.rating), rankStr(srs.ranking)));
  return lines;
}

function formatEloSection(elo: TeamElo): string[] {
  const lines: string[] = [];
  lines.push("Elo");
  lines.push("\u2500".repeat(40));
  lines.push(row("Rating", val(elo.elo, 0), "\u2014"));
  return lines;
}

function formatFpiSection(fpi: TeamFPI): string[] {
  const lines: string[] = [];
  lines.push("FPI");
  lines.push("\u2500".repeat(40));
  lines.push(row("Overall", val(fpi.fpi), "\u2014"));
  if (fpi.efficiencies) {
    lines.push(row("Offense", val(fpi.efficiencies.offense), "\u2014"));
    lines.push(row("Defense", val(fpi.efficiencies.defense), "\u2014"));
    lines.push(row("Special Teams", val(fpi.efficiencies.specialTeams), "\u2014"));
  }
  return lines;
}

export function formatRatings(
  sp: TeamSP | undefined,
  srs: TeamSRS | undefined,
  elo: TeamElo | undefined,
  fpi: TeamFPI | undefined,
  team: string,
  year: number,
): string {
  if (!sp && !srs && !elo && !fpi) {
    return `No ratings data found for ${team} (${year}).`;
  }

  const sections: string[][] = [];
  const header = `${team} \u2014 ${year} Team Ratings`;
  sections.push([header, "\u2500".repeat(40), ""]);

  if (sp) {
    sections.push(formatSpSection(sp));
  }

  if (srs) {
    sections.push(formatSrsSection(srs));
  }

  if (elo) {
    sections.push(formatEloSection(elo));
  }

  if (fpi) {
    sections.push(formatFpiSection(fpi));
  }

  const output = sections.map((s) => s.join("\n")).join("\n\n");

  if (sp) {
    return output + "\n\n* Defense: lower rating = better (opponent-adjusted)";
  }

  return output;
}
