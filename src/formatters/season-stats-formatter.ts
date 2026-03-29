import type { TeamStat } from "cfbd";

const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 16;

/**
 * Sections with known stat names in display order.
 * Unknown stats are appended in an "Other" section at the end.
 */
const STAT_SECTIONS: [string, string[]][] = [
  [
    "Scoring",
    ["passingTDs", "rushingTDs", "kickingPoints", "totalPoints"],
  ],
  [
    "Passing",
    [
      "netPassingYards",
      "completionAttempts",
      "yardsPerPass",
      "interceptions",
      "passesIntercepted",
    ],
  ],
  [
    "Rushing",
    ["rushingYards", "rushingAttempts", "yardsPerRushAttempt"],
  ],
  [
    "Downs",
    [
      "firstDowns",
      "thirdDownConversions",
      "thirdDowns",
      "fourthDownConversions",
      "fourthDowns",
    ],
  ],
  [
    "Turnovers",
    [
      "turnovers",
      "fumblesLost",
      "fumblesRecovered",
      "interceptionYards",
      "interceptionTDs",
    ],
  ],
  [
    "Penalties & Possession",
    [
      "totalPenaltiesYards",
      "penaltyYards",
      "penalties",
      "possessionTime",
    ],
  ],
  [
    "Special Teams",
    [
      "kickReturns",
      "kickReturnYards",
      "kickReturnTDs",
      "puntReturns",
      "puntReturnYards",
      "puntReturnTDs",
    ],
  ],
];

const STAT_LABELS: Record<string, string> = {
  passingTDs: "Passing TDs",
  rushingTDs: "Rushing TDs",
  kickingPoints: "Kicking Points",
  totalPoints: "Total Points",
  netPassingYards: "Net Passing Yards",
  completionAttempts: "Comp-Att",
  yardsPerPass: "Yards/Pass",
  interceptions: "INTs Thrown",
  passesIntercepted: "INTs Caught",
  rushingYards: "Rushing Yards",
  rushingAttempts: "Rush Attempts",
  yardsPerRushAttempt: "Yards/Rush",
  firstDowns: "First Downs",
  thirdDownConversions: "3rd Down Conv",
  thirdDowns: "3rd Down Att",
  fourthDownConversions: "4th Down Conv",
  fourthDowns: "4th Down Att",
  turnovers: "Turnovers",
  fumblesLost: "Fumbles Lost",
  fumblesRecovered: "Fumbles Recovered",
  interceptionYards: "INT Return Yards",
  interceptionTDs: "INT Return TDs",
  totalPenaltiesYards: "Penalties-Yards",
  penaltyYards: "Penalty Yards",
  penalties: "Penalties",
  possessionTime: "Time of Possession",
  kickReturns: "Kick Returns",
  kickReturnYards: "Kick Return Yards",
  kickReturnTDs: "Kick Return TDs",
  puntReturns: "Punt Returns",
  puntReturnYards: "Punt Return Yards",
  puntReturnTDs: "Punt Return TDs",
};

function labelFor(statName: string): string {
  return STAT_LABELS[statName] ?? statName;
}

function row(label: string, value: string): string {
  return label.padEnd(LABEL_COL_WIDTH) + value.padStart(VALUE_COL_WIDTH);
}

function weekRangeAnnotation(
  startWeek?: number,
  endWeek?: number,
): string {
  if (startWeek != null && endWeek != null) {
    return ` (Weeks ${startWeek}-${endWeek})`;
  }
  if (startWeek != null) {
    return ` (Weeks ${startWeek}+)`;
  }
  if (endWeek != null) {
    return ` (Weeks 1-${endWeek})`;
  }
  return "";
}

export function formatSeasonStats(
  stats: TeamStat[],
  team: string,
  year: number,
  startWeek?: number,
  endWeek?: number,
): string {
  if (stats.length === 0) {
    return `No season stats found for ${team}.`;
  }

  const statMap = new Map<string, string | number>();
  for (const s of stats) {
    statMap.set(s.statName, s.statValue);
  }

  const header =
    `${team} \u2014 ${year} Season Stats` +
    weekRangeAnnotation(startWeek, endWeek);
  const separator = "\u2500".repeat(40);

  const sections: string[] = [header];
  const rendered = new Set<string>();

  for (const [sectionName, statNames] of STAT_SECTIONS) {
    const sectionRows: string[] = [];
    for (const name of statNames) {
      if (statMap.has(name)) {
        sectionRows.push(row(labelFor(name), String(statMap.get(name))));
        rendered.add(name);
      }
    }
    if (sectionRows.length > 0) {
      sections.push(
        [sectionName, separator, ...sectionRows].join("\n"),
      );
    }
  }

  // Collect unknown stats into "Other" section
  const otherRows: string[] = [];
  for (const [name, value] of statMap) {
    if (!rendered.has(name)) {
      otherRows.push(row(labelFor(name), String(value)));
    }
  }
  if (otherRows.length > 0) {
    sections.push(["Other", separator, ...otherRows].join("\n"));
  }

  return sections.join("\n\n");
}
