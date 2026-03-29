import type { GameTeamStats, GameTeamStatsTeamStat } from "cfbd";

const CATEGORY_LABELS: Record<string, string> = {
  // Scoring
  kickingPoints: "Kicking Points",
  passingTDs: "Passing TDs",
  rushingTDs: "Rushing TDs",
  // Offense
  firstDowns: "First Downs",
  totalYards: "Total Yards",
  netPassingYards: "Net Passing Yards",
  completionAttempts: "Comp-Att",
  yardsPerPass: "Yards/Pass",
  rushingYards: "Rushing Yards",
  rushingAttempts: "Rush Attempts",
  yardsPerRushAttempt: "Yards/Rush",
  // Efficiency
  thirdDownEff: "3rd Down Eff",
  fourthDownEff: "4th Down Eff",
  // Turnovers & Penalties
  turnovers: "Turnovers",
  fumblesLost: "Fumbles Lost",
  interceptions: "INTs Thrown",
  totalPenaltiesYards: "Penalties-Yards",
  // Possession
  possessionTime: "Time of Possession",
  // Defense
  tackles: "Tackles",
  tacklesForLoss: "TFL",
  sacks: "Sacks",
  qbHurries: "QB Hurries",
  passesDeflected: "Passes Deflected",
  passesIntercepted: "INTs Caught",
  interceptionYards: "INT Return Yards",
  interceptionTDs: "INT Return TDs",
  fumblesRecovered: "Fumbles Recovered",
  defensiveTDs: "Defensive TDs",
  totalFumbles: "Total Fumbles",
  // Special Teams
  kickReturns: "Kick Returns",
  kickReturnYards: "Kick Return Yards",
  kickReturnTDs: "Kick Return TDs",
  puntReturns: "Punt Returns",
  puntReturnYards: "Punt Return Yards",
  puntReturnTDs: "Punt Return TDs",
};

/** Primary display order -- most coaching-relevant stats first. */
const DISPLAY_ORDER: string[] = [
  "firstDowns",
  "totalYards",
  "netPassingYards",
  "completionAttempts",
  "yardsPerPass",
  "rushingYards",
  "rushingAttempts",
  "yardsPerRushAttempt",
  "thirdDownEff",
  "fourthDownEff",
  "turnovers",
  "fumblesLost",
  "interceptions",
  "totalPenaltiesYards",
  "possessionTime",
  "sacks",
  "tacklesForLoss",
  "qbHurries",
];

const LABEL_COL_WIDTH = 22;
const STAT_COL_WIDTH = 10;

function buildStatLookup(
  homeStats: GameTeamStatsTeamStat[],
  awayStats: GameTeamStatsTeamStat[],
): Map<string, { home: string; away: string }> {
  const lookup = new Map<string, { home: string; away: string }>();

  for (const s of homeStats) {
    lookup.set(s.category, { home: s.stat, away: "" });
  }
  for (const s of awayStats) {
    const existing = lookup.get(s.category);
    if (existing) {
      existing.away = s.stat;
    } else {
      lookup.set(s.category, { home: "", away: s.stat });
    }
  }

  return lookup;
}

function orderedCategories(
  lookup: Map<string, { home: string; away: string }>,
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  for (const cat of DISPLAY_ORDER) {
    if (lookup.has(cat)) {
      ordered.push(cat);
      seen.add(cat);
    }
  }

  for (const cat of lookup.keys()) {
    if (!seen.has(cat)) {
      ordered.push(cat);
    }
  }

  return ordered;
}

function labelFor(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

function formatGameBlock(game: GameTeamStats): string | null {
  if (!game.teams || game.teams.length === 0) {
    return null;
  }

  const home = game.teams.find((t) => t.homeAway === "home");
  const away = game.teams.find((t) => t.homeAway === "away");

  if (!home || !away) {
    return null;
  }

  const homeStats = home.stats ?? [];
  const awayStats = away.stats ?? [];
  const lookup = buildStatLookup(homeStats, awayStats);
  const categories = orderedCategories(lookup);

  const homeName = home.team;
  const awayName = away.team;

  const headerLine = `${homeName} vs ${awayName} — Box Score`;
  const separator = "─".repeat(
    Math.max(headerLine.length, LABEL_COL_WIDTH + STAT_COL_WIDTH * 2),
  );

  const lines: string[] = [headerLine, separator];

  // Column headers
  const colHeader =
    "".padEnd(LABEL_COL_WIDTH) +
    homeName.padStart(STAT_COL_WIDTH) +
    awayName.padStart(STAT_COL_WIDTH);
  lines.push(colHeader);

  for (const cat of categories) {
    const vals = lookup.get(cat);
    if (!vals) continue;

    const label = labelFor(cat);
    const line =
      label.padEnd(LABEL_COL_WIDTH) +
      vals.home.padStart(STAT_COL_WIDTH) +
      vals.away.padStart(STAT_COL_WIDTH);
    lines.push(line);
  }

  return lines.join("\n");
}

export function formatBoxScore(
  stats: GameTeamStats[],
  team: string,
): string {
  if (!stats || stats.length === 0) {
    return `No box score data found for ${team}.`;
  }

  const blocks: string[] = [];

  for (const game of stats) {
    const block = formatGameBlock(game);
    if (block) {
      blocks.push(block);
    }
  }

  if (blocks.length === 0) {
    return `No box score data found for ${team}.`;
  }

  return blocks.join("\n\n");
}
