import type { TeamRecord, TeamRecords } from "cfbd";

const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 10;

function rec(r: TeamRecord): string {
  const base = `${r.wins}-${r.losses}`;
  return r.ties > 0 ? `${base}-${r.ties}` : base;
}

function row(label: string, value: string): string {
  return label.padEnd(LABEL_COL_WIDTH) + value.padStart(VALUE_COL_WIDTH);
}

function formatRecordSplits(record: TeamRecords): string[] {
  const lines: string[] = [];

  lines.push(`${record.team} \u2014 ${record.year} Season Record`);
  lines.push("\u2500".repeat(40));
  lines.push(row("Overall", rec(record.total)));
  lines.push(row("Conference", rec(record.conferenceGames)));
  lines.push(row("Home", rec(record.homeGames)));
  lines.push(row("Away", rec(record.awayGames)));

  if (record.neutralSiteGames.games > 0) {
    lines.push(row("Neutral", rec(record.neutralSiteGames)));
  }

  if (record.postseason.games > 0) {
    lines.push(row("Postseason", rec(record.postseason)));
  }

  return lines;
}

function formatExpectedWins(record: TeamRecords): string[] {
  const lines: string[] = [];

  lines.push("Performance vs Expectation");
  lines.push("\u2500".repeat(40));

  if (record.expectedWins == null) {
    lines.push(row("Expected Wins", "not available"));
    return lines;
  }

  const expected = record.expectedWins;
  const actual = record.total.wins;
  const diff = actual - expected;

  lines.push(row("Expected Wins", expected.toFixed(1)));
  lines.push(row("Actual Wins", String(actual)));

  const rounded = Math.round(diff * 10) / 10;
  let direction: string;
  if (rounded === 0) {
    direction = "(met expectations)";
  } else if (rounded > 0) {
    direction = "(overperformed)";
  } else {
    direction = "(underperformed)";
  }

  const sign = rounded > 0 ? "+" : "";
  const diffStr = `${sign}${rounded.toFixed(1)}  ${direction}`;
  lines.push(row("Difference", diffStr));

  return lines;
}

export function formatSeasonRecords(
  records: TeamRecords[],
  team: string,
): string {
  const record = records.find(
    (r) => r.team.toLowerCase() === team.toLowerCase(),
  );

  if (!record) {
    return `No records found for ${team}.`;
  }

  const splits = formatRecordSplits(record);
  const expected = formatExpectedWins(record);

  return [...splits, "", ...expected].join("\n");
}
