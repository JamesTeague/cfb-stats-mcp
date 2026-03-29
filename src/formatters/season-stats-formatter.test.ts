import { describe, expect, it } from "vitest";
import { formatSeasonStats } from "./season-stats-formatter.js";
import type { TeamStat } from "cfbd";

function makeStat(
  statName: string,
  statValue: string | number,
): TeamStat {
  return {
    season: 2024,
    team: "Alabama",
    conference: "SEC",
    statName,
    statValue,
  };
}

describe("formatSeasonStats", () => {
  it("groups known stats into logical sections", () => {
    const stats = [
      makeStat("passingTDs", 32),
      makeStat("rushingYards", 2450),
      makeStat("thirdDownConversions", 78),
      makeStat("turnovers", 14),
    ];
    const result = formatSeasonStats(stats, "Alabama", 2024);
    expect(result).toContain("Scoring");
    expect(result).toContain("32");
    expect(result).toContain("Rushing");
    expect(result).toContain("2450");
    expect(result).toContain("Downs");
    expect(result).toContain("78");
    expect(result).toContain("Turnovers");
    expect(result).toContain("14");
  });

  it("displays string statValues as-is", () => {
    const stats = [makeStat("completionAttempts", "234-387")];
    const result = formatSeasonStats(stats, "Alabama", 2024);
    expect(result).toContain("234-387");
  });

  it("appends unknown stat categories in Other section", () => {
    const stats = [
      makeStat("rushingYards", 2450),
      makeStat("someFutureStat", 99),
    ];
    const result = formatSeasonStats(stats, "Alabama", 2024);
    expect(result).toContain("Rushing");
    expect(result).toContain("2450");
    expect(result).toContain("Other");
    expect(result).toContain("someFutureStat");
    expect(result).toContain("99");

    // Unknown should appear after known sections
    const rushingIdx = result.indexOf("Rushing");
    const otherIdx = result.indexOf("Other");
    expect(otherIdx).toBeGreaterThan(rushingIdx);
  });

  it("includes week range annotation when both provided", () => {
    const stats = [makeStat("rushingYards", 1200)];
    const result = formatSeasonStats(stats, "Alabama", 2024, 5, 10);
    expect(result).toContain("Weeks 5-10");
  });

  it("returns empty state for empty array", () => {
    const result = formatSeasonStats([], "Alabama", 2024);
    expect(result).toBe("No season stats found for Alabama.");
  });

  it("includes team name and year in header", () => {
    const stats = [makeStat("rushingYards", 2450)];
    const result = formatSeasonStats(stats, "Alabama", 2024);
    expect(result).toContain("Alabama \u2014 2024");
  });

  it("handles single week range bound — start only", () => {
    const stats = [makeStat("rushingYards", 1200)];
    const result = formatSeasonStats(stats, "Alabama", 2024, 5);
    expect(result).toContain("Weeks 5+");
  });

  it("handles single week range bound — end only", () => {
    const stats = [makeStat("rushingYards", 1200)];
    const result = formatSeasonStats(
      stats,
      "Alabama",
      2024,
      undefined,
      10,
    );
    expect(result).toContain("Weeks 1-10");
  });
});
