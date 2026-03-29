import type {
  AdjustedTeamMetrics,
  AdvancedSeasonStat,
  TeamSeasonPredictedPointsAdded,
} from "cfbd";

const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 10;

function val(v: number | null | undefined, decimals = 2): string {
  return v != null ? v.toFixed(decimals) : "\u2014";
}

function pct(v: number | null | undefined): string {
  return v != null ? (v * 100).toFixed(1) + "%" : "\u2014";
}

function row(label: string, value: string): string {
  return label.padEnd(LABEL_COL_WIDTH) + value.padStart(VALUE_COL_WIDTH);
}

const SEP = "\u2500".repeat(40);

function formatEpaSection(
  adjusted: AdjustedTeamMetrics,
  hasWeekRange: boolean,
): string[] {
  const sections: string[] = [];

  // EPA
  const epaHeader = hasWeekRange
    ? "EPA (Opponent-Adjusted) \u2014 full season"
    : "EPA (Opponent-Adjusted)";
  sections.push(
    [
      epaHeader,
      SEP,
      "  Offense",
      "  " + row("Total", val(adjusted.epa.total)),
      "  " + row("Passing", val(adjusted.epa.passing)),
      "  " + row("Rushing", val(adjusted.epa.rushing)),
      "  Defense",
      "  " + row("Total", val(adjusted.epaAllowed.total)),
      "  " + row("Passing", val(adjusted.epaAllowed.passing)),
      "  " + row("Rushing", val(adjusted.epaAllowed.rushing)),
    ].join("\n"),
  );

  // Adjusted Success Rate
  sections.push(
    [
      "Adjusted Success Rate",
      SEP,
      "  Offense",
      "  " + row("Total", pct(adjusted.successRate.total)),
      "  " + row("Standard Downs", pct(adjusted.successRate.standardDowns)),
      "  " + row("Passing Downs", pct(adjusted.successRate.passingDowns)),
      "  Defense",
      "  " + row("Total", pct(adjusted.successRateAllowed.total)),
      "  " +
        row(
          "Standard Downs",
          pct(adjusted.successRateAllowed.standardDowns),
        ),
      "  " +
        row(
          "Passing Downs",
          pct(adjusted.successRateAllowed.passingDowns),
        ),
    ].join("\n"),
  );

  // Adjusted Explosiveness
  sections.push(
    [
      "Adjusted Explosiveness",
      SEP,
      row("Offense", val(adjusted.explosiveness)),
      row("Defense", val(adjusted.explosivenessAllowed)),
    ].join("\n"),
  );

  return sections;
}

function formatRawSection(advanced: AdvancedSeasonStat): string[] {
  const sections: string[] = [];
  const off = advanced.offense;
  const def = advanced.defense;

  // PPA (Raw)
  sections.push(
    [
      "PPA (Raw)",
      SEP,
      "  Offense",
      "  " + row("Overall PPA", val(off.ppa)),
      "  " + row("Passing Plays PPA", val(off.passingPlays.ppa)),
      "  " + row("Rushing Plays PPA", val(off.rushingPlays.ppa)),
      "  " + row("Success Rate", pct(off.successRate)),
      "  " + row("Explosiveness", val(off.explosiveness)),
      "  Defense",
      "  " + row("Overall PPA", val(def.ppa)),
      "  " + row("Passing Plays PPA", val(def.passingPlays.ppa)),
      "  " + row("Rushing Plays PPA", val(def.rushingPlays.ppa)),
      "  " + row("Success Rate", pct(def.successRate)),
      "  " + row("Explosiveness", val(def.explosiveness)),
    ].join("\n"),
  );

  // Havoc
  sections.push(
    [
      "Havoc",
      SEP,
      "  Offense (opponent disruption of our offense)",
      "  " + row("Total", pct(off.havoc.total)),
      "  " + row("Front Seven", pct(off.havoc.frontSeven)),
      "  " + row("DB", pct(off.havoc.db)),
      "  Defense (our disruption of opponent)",
      "  " + row("Total", pct(def.havoc.total)),
      "  " + row("Front Seven", pct(def.havoc.frontSeven)),
      "  " + row("DB", pct(def.havoc.db)),
    ].join("\n"),
  );

  // Rushing Detail
  sections.push(
    [
      "Rushing Detail",
      SEP,
      "  Offense",
      "  " + row("Line Yards", val(off.lineYards)),
      "  " + row("Second Level Yards", val(off.secondLevelYards)),
      "  " + row("Open Field Yards", val(off.openFieldYards)),
      "  " + row("Stuff Rate", pct(off.stuffRate)),
      "  " + row("Power Success", pct(off.powerSuccess)),
      "  Defense",
      "  " + row("Line Yards", val(def.lineYards)),
      "  " + row("Second Level Yards", val(def.secondLevelYards)),
      "  " + row("Open Field Yards", val(def.openFieldYards)),
      "  " + row("Stuff Rate", pct(def.stuffRate)),
      "  " + row("Power Success", pct(def.powerSuccess)),
    ].join("\n"),
  );

  return sections;
}

function formatPpaByDownSection(
  ppa: TeamSeasonPredictedPointsAdded,
  hasWeekRange: boolean,
): string {
  const off = ppa.offense;
  const def = ppa.defense;

  const header = hasWeekRange
    ? "PPA by Down \u2014 full season"
    : "PPA by Down";

  return [
    header,
    SEP,
    "  Offense",
    "  " + row("Overall", val(off.overall)),
    "  " + row("1st Down", val(off.firstDown)),
    "  " + row("2nd Down", val(off.secondDown)),
    "  " + row("3rd Down", val(off.thirdDown)),
    "  " + row("Rushing", val(off.rushing)),
    "  " + row("Passing", val(off.passing)),
    "  Defense",
    "  " + row("Overall", val(def.overall)),
    "  " + row("1st Down", val(def.firstDown)),
    "  " + row("2nd Down", val(def.secondDown)),
    "  " + row("3rd Down", val(def.thirdDown)),
    "  " + row("Rushing", val(def.rushing)),
    "  " + row("Passing", val(def.passing)),
  ].join("\n");
}

export function formatSeasonAdvanced(
  adjusted: AdjustedTeamMetrics | undefined,
  advanced: AdvancedSeasonStat | undefined,
  ppa: TeamSeasonPredictedPointsAdded | undefined,
  team: string,
  year: number,
  hasWeekRange: boolean,
): string {
  if (!adjusted && !advanced && !ppa) {
    return `No advanced stats found for ${team} (${year}).`;
  }

  const header = `${team} \u2014 ${year} Advanced Season Stats`;
  const sections: string[] = [header];

  // EPA section (from adjusted) — primary metric
  if (adjusted) {
    sections.push(...formatEpaSection(adjusted, hasWeekRange));
  } else {
    sections.push(`EPA data not available for ${year}.`);
  }

  // Raw efficiency section (from advanced)
  if (advanced) {
    sections.push(...formatRawSection(advanced));
  }

  // PPA by Down section (from ppa)
  if (ppa) {
    sections.push(formatPpaByDownSection(ppa, hasWeekRange));
  }

  // Week range footnote
  if (hasWeekRange && (adjusted || ppa)) {
    sections.push(
      "Note: EPA and PPA-by-down reflect full season data (week range not supported by these endpoints).",
    );
  }

  return sections.join("\n\n");
}
