import type { AdvancedGameStat, GameHavocStats } from "cfbd";

const LABEL_COL_WIDTH = 22;
const STAT_COL_WIDTH = 10;

function pct(value: number | null): string {
  if (value == null) return "\u2014";
  // API returns rates as decimals (e.g. 0.482 = 48.2%)
  const asPercent = Math.abs(value) < 1 ? value * 100 : value;
  return `${asPercent.toFixed(1)}%`;
}

function ppa(value: number | null): string {
  if (value == null) return "\u2014";
  return value.toFixed(2);
}

function num(value: number | null): string {
  if (value == null) return "\u2014";
  return value.toFixed(2);
}

function row(label: string, offense: string, defense: string): string {
  return (
    label.padEnd(LABEL_COL_WIDTH) +
    offense.padStart(STAT_COL_WIDTH) +
    defense.padStart(STAT_COL_WIDTH)
  );
}

function sectionHeader(): string {
  return row("", "Offense", "Defense");
}

function matchHavoc(
  adv: AdvancedGameStat,
  havocList: GameHavocStats[],
): GameHavocStats | undefined {
  return havocList.find(
    (h) => h.gameId === adv.gameId ||
      (h.week === adv.week && h.team === adv.team),
  );
}

function formatEfficiency(adv: AdvancedGameStat): string[] {
  const lines: string[] = [];
  lines.push("Efficiency");
  lines.push(sectionHeader());
  lines.push(row("PPA/Play", ppa(adv.offense.ppa), ppa(adv.defense.ppa)));
  lines.push(
    row("Total PPA", num(adv.offense.totalPPA), num(adv.defense.totalPPA)),
  );
  lines.push(
    row(
      "Success Rate",
      pct(adv.offense.successRate),
      pct(adv.defense.successRate),
    ),
  );
  lines.push(
    row(
      "Explosiveness",
      num(adv.offense.explosiveness),
      num(adv.defense.explosiveness),
    ),
  );
  return lines;
}

function formatRushing(adv: AdvancedGameStat): string[] {
  const lines: string[] = [];
  lines.push("Rushing");
  lines.push(sectionHeader());
  lines.push(
    row(
      "PPA/Play",
      ppa(adv.offense.rushingPlays.ppa),
      ppa(adv.defense.rushingPlays.ppa),
    ),
  );
  lines.push(
    row(
      "Success Rate",
      pct(adv.offense.rushingPlays.successRate),
      pct(adv.defense.rushingPlays.successRate),
    ),
  );
  lines.push(
    row(
      "Explosiveness",
      num(adv.offense.rushingPlays.explosiveness),
      num(adv.defense.rushingPlays.explosiveness),
    ),
  );
  lines.push(row("Line Yards", num(adv.offense.lineYards), "\u2014"));
  lines.push(row("Stuff Rate", "\u2014", pct(adv.defense.stuffRate)));
  lines.push(
    row("Power Success", pct(adv.offense.powerSuccess), "\u2014"),
  );
  return lines;
}

function formatPassing(adv: AdvancedGameStat): string[] {
  const lines: string[] = [];
  lines.push("Passing");
  lines.push(sectionHeader());
  lines.push(
    row(
      "PPA/Play",
      ppa(adv.offense.passingPlays.ppa),
      ppa(adv.defense.passingPlays.ppa),
    ),
  );
  lines.push(
    row(
      "Success Rate",
      pct(adv.offense.passingPlays.successRate),
      pct(adv.defense.passingPlays.successRate),
    ),
  );
  lines.push(
    row(
      "Explosiveness",
      num(adv.offense.passingPlays.explosiveness),
      num(adv.defense.passingPlays.explosiveness),
    ),
  );
  return lines;
}

function formatSituational(adv: AdvancedGameStat): string[] {
  const lines: string[] = [];
  lines.push("Situational");
  lines.push(sectionHeader());
  lines.push(
    row(
      "Standard Downs PPA",
      ppa(adv.offense.standardDowns.ppa),
      ppa(adv.defense.standardDowns.ppa),
    ),
  );
  lines.push(
    row(
      "Passing Downs PPA",
      ppa(adv.offense.passingDowns.ppa),
      ppa(adv.defense.passingDowns.ppa),
    ),
  );
  return lines;
}

function formatHavocSection(havoc: GameHavocStats): string[] {
  const lines: string[] = [];
  lines.push("Havoc");
  lines.push(sectionHeader());
  lines.push(
    row(
      "Havoc Rate",
      pct(havoc.offense.havocRate),
      pct(havoc.defense.havocRate),
    ),
  );
  lines.push(
    row("Front 7 Havoc", "\u2014", pct(havoc.defense.frontSevenHavocRate)),
  );
  lines.push(row("DB Havoc", "\u2014", pct(havoc.defense.dbHavocRate)));
  return lines;
}

function formatGameBlock(
  adv: AdvancedGameStat,
  havoc: GameHavocStats | undefined,
): string {
  const header = `${adv.team} vs ${adv.opponent} \u2014 Advanced Analytics`;
  const separator = "\u2500".repeat(
    Math.max(header.length, LABEL_COL_WIDTH + STAT_COL_WIDTH * 2),
  );

  const sections: string[][] = [
    [header, separator, ""],
    formatEfficiency(adv),
    formatRushing(adv),
    formatPassing(adv),
    formatSituational(adv),
  ];

  if (havoc) {
    sections.push(formatHavocSection(havoc));
  }

  return sections.map((s) => s.join("\n")).join("\n\n");
}

export function formatAdvancedStats(
  advanced: AdvancedGameStat[],
  havoc: GameHavocStats[],
  team: string,
): string {
  if (advanced.length === 0) {
    return `No advanced stats found for ${team}.`;
  }

  const blocks: string[] = [];
  for (const adv of advanced) {
    const matched = matchHavoc(adv, havoc);
    blocks.push(formatGameBlock(adv, matched));
  }

  return blocks.join("\n\n");
}
