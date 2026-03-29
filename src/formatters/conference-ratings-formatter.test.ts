import { describe, expect, it } from "vitest";
import {
  formatConferenceTeams,
  formatConferenceAggregate,
} from "./conference-ratings-formatter.js";
import type { TeamSP, ConferenceSP } from "cfbd";

function makeTeamSp(team: string, rating: number, offRating: number, defRating: number): TeamSP {
  return {
    year: 2024,
    team,
    conference: "SEC",
    rating,
    ranking: null,
    secondOrderWins: null,
    sos: null,
    offense: {
      pace: null,
      runRate: null,
      passingDowns: null,
      standardDowns: null,
      passing: null,
      rushing: null,
      explosiveness: null,
      success: null,
      rating: offRating,
      ranking: null,
    },
    defense: {
      havoc: { db: null, frontSeven: null, total: null },
      passingDowns: null,
      standardDowns: null,
      passing: null,
      rushing: null,
      explosiveness: null,
      success: null,
      rating: defRating,
      ranking: null,
    },
    specialTeams: { rating: null },
  };
}

function makeConferenceSp(conference: string, rating: number): ConferenceSP {
  return {
    year: 2024,
    conference,
    rating,
    secondOrderWins: null,
    sos: null,
    offense: {
      pace: null,
      runRate: null,
      passingDowns: null,
      standardDowns: null,
      passing: null,
      rushing: null,
      explosiveness: null,
      success: null,
      rating: 4.1,
    },
    defense: {
      havoc: { db: null, frontSeven: null, total: null },
      passingDowns: null,
      standardDowns: null,
      passing: null,
      rushing: null,
      explosiveness: null,
      success: null,
      rating: -1.8,
    },
    specialTeams: { rating: 0.3 },
  };
}

describe("formatConferenceTeams", () => {
  it("ranks teams by SP+ overall rating descending", () => {
    const teams = [
      makeTeamSp("Auburn", 3.2, 5.0, -2.0),
      makeTeamSp("Alabama", 8.5, 12.3, -4.2),
      makeTeamSp("Georgia", 7.8, 10.1, -3.5),
    ];
    const result = formatConferenceTeams(teams, "SEC", 2024);
    const lines = result.split("\n");
    const alabamaLine = lines.find((l) => l.includes("Alabama"));
    const georgiaLine = lines.find((l) => l.includes("Georgia"));
    const auburnLine = lines.find((l) => l.includes("Auburn"));
    expect(alabamaLine).toBeDefined();
    expect(georgiaLine).toBeDefined();
    expect(auburnLine).toBeDefined();
    // Alabama (8.5) should be ranked before Georgia (7.8) and Auburn (3.2)
    const alabamaIdx = lines.indexOf(alabamaLine!);
    const georgiaIdx = lines.indexOf(georgiaLine!);
    const auburnIdx = lines.indexOf(auburnLine!);
    expect(alabamaIdx).toBeLessThan(georgiaIdx);
    expect(georgiaIdx).toBeLessThan(auburnIdx);
  });

  it("shows rank column with sequential numbers", () => {
    const teams = [
      makeTeamSp("Alabama", 8.5, 12.3, -4.2),
      makeTeamSp("Georgia", 7.8, 10.1, -3.5),
    ];
    const result = formatConferenceTeams(teams, "SEC", 2024);
    // Should have rank numbers
    const lines = result.split("\n");
    const alabamaLine = lines.find((l) => l.includes("Alabama"));
    expect(alabamaLine).toContain("1");
    const georgiaLine = lines.find((l) => l.includes("Georgia"));
    expect(georgiaLine).toContain("2");
  });

  it("returns empty state for empty array", () => {
    const result = formatConferenceTeams([], "SEC", 2024);
    expect(result).toBe("No SP+ data found for SEC (2024).");
  });

  it("includes conference name and year in header", () => {
    const teams = [makeTeamSp("Alabama", 8.5, 12.3, -4.2)];
    const result = formatConferenceTeams(teams, "SEC", 2024);
    expect(result).toContain("SEC \u2014 2024 SP+ Team Rankings");
  });

  it("includes defense polarity footnote", () => {
    const teams = [makeTeamSp("Alabama", 8.5, 12.3, -4.2)];
    const result = formatConferenceTeams(teams, "SEC", 2024);
    expect(result).toContain("* Defense: lower rating = better (opponent-adjusted)");
  });
});

describe("formatConferenceAggregate", () => {
  it("shows overall, offense, defense ratings", () => {
    const data = [makeConferenceSp("SEC", 5.2)];
    const result = formatConferenceAggregate(data, "SEC", 2024);
    expect(result).toContain("Overall");
    expect(result).toContain("5.2");
    expect(result).toContain("Offense");
    expect(result).toContain("4.1");
    expect(result).toContain("Defense*");
    expect(result).toContain("-1.8");
    expect(result).toContain("Special Teams");
    expect(result).toContain("0.3");
  });

  it("matches conference case-insensitively", () => {
    const data = [makeConferenceSp("SEC", 5.2)];
    const result = formatConferenceAggregate(data, "sec", 2024);
    expect(result).toContain("5.2");
  });

  it("returns empty state when conference not found", () => {
    const data = [makeConferenceSp("SEC", 5.2)];
    const result = formatConferenceAggregate(data, "Big Ten", 2024);
    expect(result).toBe("No conference SP+ data found for Big Ten (2024).");
  });

  it("includes conference name and year in header", () => {
    const data = [makeConferenceSp("SEC", 5.2)];
    const result = formatConferenceAggregate(data, "SEC", 2024);
    expect(result).toContain("SEC \u2014 2024 Conference SP+ Rating");
  });

  it("includes defense polarity footnote", () => {
    const data = [makeConferenceSp("SEC", 5.2)];
    const result = formatConferenceAggregate(data, "SEC", 2024);
    expect(result).toContain("* Defense: lower rating = better (opponent-adjusted)");
  });
});
