import { describe, expect, it } from "vitest";
import { formatSeasonAdvanced } from "./season-advanced-formatter.js";
import type {
  AdjustedTeamMetrics,
  AdvancedSeasonStat,
  TeamSeasonPredictedPointsAdded,
} from "cfbd";

function makeAdjusted(
  overrides?: Partial<AdjustedTeamMetrics>,
): AdjustedTeamMetrics {
  return {
    year: 2024,
    teamId: 1,
    team: "Alabama",
    conference: "SEC",
    epa: { rushing: 0.08, passing: 0.12, total: 0.18 },
    epaAllowed: { rushing: -0.05, passing: -0.1, total: -0.14 },
    successRate: { passingDowns: 0.42, standardDowns: 0.55, total: 0.48 },
    successRateAllowed: {
      passingDowns: 0.35,
      standardDowns: 0.4,
      total: 0.38,
    },
    rushing: {
      highlightYards: 50,
      openFieldYards: 120,
      secondLevelYards: 200,
      lineYards: 350,
    },
    rushingAllowed: {
      highlightYards: 30,
      openFieldYards: 80,
      secondLevelYards: 150,
      lineYards: 300,
    },
    explosiveness: 1.25,
    explosivenessAllowed: 1.1,
    ...overrides,
  };
}

function makeSide(overrides?: Record<string, unknown>) {
  return {
    passingPlays: {
      explosiveness: 1.3,
      successRate: 0.45,
      totalPPA: 85.2,
      ppa: 0.3,
      rate: 0.55,
    },
    rushingPlays: {
      explosiveness: 1.15,
      successRate: 0.48,
      totalPPA: 42.1,
      ppa: 0.1,
      rate: 0.45,
    },
    passingDowns: {
      explosiveness: 1.2,
      successRate: 0.38,
      ppa: 0.22,
      rate: 0.3,
    },
    standardDowns: {
      explosiveness: 1.1,
      successRate: 0.52,
      ppa: 0.15,
      rate: 0.7,
    },
    havoc: { db: 0.04, frontSeven: 0.08, total: 0.12 },
    fieldPosition: {
      averagePredictedPoints: 1.2,
      averageStart: 28.5,
    },
    pointsPerOpportunity: 3.8,
    totalOpportunies: 150, // NOTE: SDK typo
    openFieldYardsTotal: 420,
    openFieldYards: 1.2,
    secondLevelYardsTotal: 680,
    secondLevelYards: 1.8,
    lineYardsTotal: 900,
    lineYards: 2.5,
    stuffRate: 0.18,
    powerSuccess: 0.65,
    explosiveness: 1.3,
    successRate: 0.52,
    totalPPA: 127.3,
    ppa: 0.25,
    drives: 160,
    plays: 850,
    ...overrides,
  };
}

function makeDefenseSide(overrides?: Record<string, unknown>) {
  return {
    passingPlays: {
      explosiveness: 1.15,
      successRate: 0.38,
      totalPPA: -55.2,
      ppa: -0.22,
      rate: 0.52,
    },
    rushingPlays: {
      explosiveness: 1.05,
      successRate: 0.35,
      totalPPA: -30.5,
      ppa: -0.08,
      rate: 0.48,
    },
    passingDowns: {
      explosiveness: 1.1,
      successRate: 0.32,
      totalPPA: -28.1,
      ppa: -0.18,
      rate: 0.28,
    },
    standardDowns: {
      explosiveness: 1.0,
      successRate: 0.42,
      ppa: -0.1,
      rate: 0.72,
    },
    havoc: { db: 0.05, frontSeven: 0.1, total: 0.15 },
    fieldPosition: {
      averagePredictedPoints: 0.8,
      averageStart: 30.2,
    },
    pointsPerOpportunity: 2.5,
    totalOpportunies: 148,
    openFieldYardsTotal: 320,
    openFieldYards: 0.9,
    secondLevelYardsTotal: 520,
    secondLevelYards: 1.4,
    lineYardsTotal: 780,
    lineYards: 2.1,
    stuffRate: 0.22,
    powerSuccess: 0.55,
    explosiveness: 1.15,
    successRate: 0.4,
    totalPPA: -85.7,
    ppa: -0.18,
    drives: 155,
    plays: 830,
    ...overrides,
  };
}

function makeAdvanced(
  overrides?: Partial<AdvancedSeasonStat>,
): AdvancedSeasonStat {
  return {
    season: 2024,
    team: "Alabama",
    conference: "SEC",
    offense: makeSide() as AdvancedSeasonStat["offense"],
    defense: makeDefenseSide() as AdvancedSeasonStat["defense"],
    ...overrides,
  };
}

function makePpa(
  overrides?: Partial<TeamSeasonPredictedPointsAdded>,
): TeamSeasonPredictedPointsAdded {
  return {
    season: 2024,
    conference: "SEC",
    team: "Alabama",
    offense: {
      cumulative: { rushing: 45.2, passing: 82.1, total: 127.3 },
      thirdDown: 0.15,
      secondDown: 0.22,
      firstDown: 0.18,
      rushing: 0.08,
      passing: 0.25,
      overall: 0.16,
    },
    defense: {
      cumulative: { rushing: -30.5, passing: -55.2, total: -85.7 },
      thirdDown: -0.12,
      secondDown: -0.18,
      firstDown: -0.1,
      rushing: -0.06,
      passing: -0.2,
      overall: -0.13,
    },
    ...overrides,
  };
}

describe("formatSeasonAdvanced", () => {
  it("shows EPA section first with offense/defense splits", () => {
    const result = formatSeasonAdvanced(
      makeAdjusted(),
      makeAdvanced(),
      makePpa(),
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("EPA (Opponent-Adjusted)");
    // EPA should appear before PPA sections
    const epaIdx = result.indexOf("EPA (Opponent-Adjusted)");
    const ppaIdx = result.indexOf("PPA (Raw)");
    expect(epaIdx).toBeLessThan(ppaIdx);
    // Offense/defense EPA values
    expect(result).toContain("0.18");
    expect(result).toContain("-0.14");
  });

  it("labels PPA clearly as raw", () => {
    const result = formatSeasonAdvanced(
      makeAdjusted(),
      makeAdvanced(),
      makePpa(),
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("PPA (Raw)");
  });

  it("shows havoc breakdowns for offense and defense", () => {
    const result = formatSeasonAdvanced(
      undefined,
      makeAdvanced(),
      undefined,
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("Havoc");
    // Offense havoc total 12.0%
    expect(result).toContain("12.0%");
    // Defense havoc total 15.0%
    expect(result).toContain("15.0%");
  });

  it("shows rushing detail (line yards, stuff rate)", () => {
    const result = formatSeasonAdvanced(
      undefined,
      makeAdvanced(),
      undefined,
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("Rushing Detail");
    expect(result).toContain("2.50"); // offense line yards
    expect(result).toContain("18.0%"); // offense stuff rate
  });

  it("shows PPA by down (1st, 2nd, 3rd)", () => {
    const result = formatSeasonAdvanced(
      undefined,
      undefined,
      makePpa(),
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("PPA by Down");
    expect(result).toContain("0.18"); // 1st down offense
    expect(result).toContain("0.22"); // 2nd down offense
    expect(result).toContain("0.15"); // 3rd down offense
  });

  it("annotates week-range-limited sections when hasWeekRange is true", () => {
    const result = formatSeasonAdvanced(
      makeAdjusted(),
      makeAdvanced(),
      makePpa(),
      "Alabama",
      2024,
      true,
    );
    expect(result).toContain("full season");
    expect(result).toContain("week range not supported");
  });

  it("gracefully handles null adjusted stats (older seasons)", () => {
    const result = formatSeasonAdvanced(
      undefined,
      makeAdvanced(),
      makePpa(),
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("EPA data not available");
    // Rest of output still present
    expect(result).toContain("PPA (Raw)");
    expect(result).toContain("PPA by Down");
  });

  it("handles null explosiveness with em-dash", () => {
    const adv = makeAdvanced();
    adv.offense.explosiveness = null;
    const result = formatSeasonAdvanced(
      undefined,
      adv,
      undefined,
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("\u2014"); // em-dash
  });

  it("returns empty state when all sources are empty/undefined", () => {
    const result = formatSeasonAdvanced(
      undefined,
      undefined,
      undefined,
      "Alabama",
      2024,
      false,
    );
    expect(result).toBe("No advanced stats found for Alabama (2024).");
  });

  it("includes team name and year in header", () => {
    const result = formatSeasonAdvanced(
      makeAdjusted(),
      makeAdvanced(),
      makePpa(),
      "Alabama",
      2024,
      false,
    );
    expect(result).toContain("Alabama \u2014 2024 Advanced Season Stats");
  });
});
