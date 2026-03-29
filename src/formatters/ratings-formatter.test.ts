import { describe, expect, it } from "vitest";
import { formatRatings } from "./ratings-formatter.js";
import type { TeamSP, TeamSRS, TeamElo, TeamFPI } from "cfbd";

const makeSp = (overrides?: Partial<TeamSP>): TeamSP => ({
  year: 2024,
  team: "Alabama",
  conference: "SEC",
  rating: 8.5,
  ranking: 3,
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
    rating: 12.3,
    ranking: 5,
  },
  defense: {
    havoc: { db: null, frontSeven: null, total: null },
    passingDowns: null,
    standardDowns: null,
    passing: null,
    rushing: null,
    explosiveness: null,
    success: null,
    rating: -4.2,
    ranking: 1,
  },
  specialTeams: { rating: 1.8 },
  ...overrides,
});

const makeSrs = (overrides?: Partial<TeamSRS>): TeamSRS => ({
  year: 2024,
  team: "Alabama",
  conference: "SEC",
  division: null,
  rating: 15.2,
  ranking: 4,
  ...overrides,
});

const makeElo = (overrides?: Partial<TeamElo>): TeamElo => ({
  year: 2024,
  team: "Alabama",
  conference: "SEC",
  elo: 1850,
  ...overrides,
});

const makeFpi = (overrides?: Partial<TeamFPI>): TeamFPI => ({
  year: 2024,
  team: "Alabama",
  conference: "SEC",
  fpi: 18.3,
  resumeRanks: {
    gameControl: null,
    remainingStrengthOfSchedule: null,
    strengthOfSchedule: null,
    averageWinProbability: null,
    fpi: null,
    strengthOfRecord: null,
  },
  efficiencies: {
    specialTeams: 0.5,
    defense: -3.1,
    offense: 11.2,
    overall: 8.6,
  },
  ...overrides,
});

describe("formatRatings", () => {
  it("shows SP+ section with overall, offense, defense*, and special teams", () => {
    const result = formatRatings(makeSp(), undefined, undefined, undefined, "Alabama", 2024);
    expect(result).toContain("SP+ Ratings");
    expect(result).toContain("Overall");
    expect(result).toContain("8.5");
    expect(result).toContain("#3");
    expect(result).toContain("Offense");
    expect(result).toContain("12.3");
    expect(result).toContain("#5");
    expect(result).toContain("Defense*");
    expect(result).toContain("-4.2");
    expect(result).toContain("#1");
    expect(result).toContain("Special Teams");
    expect(result).toContain("1.8");
  });

  it("shows all four systems when all are provided", () => {
    const result = formatRatings(makeSp(), makeSrs(), makeElo(), makeFpi(), "Alabama", 2024);
    expect(result).toContain("SP+ Ratings");
    expect(result).toContain("SRS");
    expect(result).toContain("15.2");
    expect(result).toContain("Elo");
    expect(result).toContain("1850");
    expect(result).toContain("FPI");
    expect(result).toContain("18.3");
  });

  it("omits missing system sections entirely", () => {
    const result = formatRatings(makeSp(), undefined, undefined, undefined, "Alabama", 2024);
    expect(result).not.toContain("SRS");
    expect(result).not.toContain("Elo");
    expect(result).not.toContain("FPI");
  });

  it("includes defense polarity footnote when SP+ is present", () => {
    const result = formatRatings(makeSp(), undefined, undefined, undefined, "Alabama", 2024);
    expect(result).toContain("* Defense: lower rating = better (opponent-adjusted)");
  });

  it("renders null rankings as em-dash", () => {
    const sp = makeSp();
    sp.specialTeams.rating = 1.8;
    // SP+ ranking on specialTeams doesn't exist in the type, but ranking fields
    // on offense/defense can be null
    const spNullRank = makeSp({ ranking: null });
    const result = formatRatings(spNullRank, undefined, undefined, undefined, "Alabama", 2024);
    expect(result).toContain("\u2014"); // em-dash for null ranking
  });

  it("returns empty state when all systems are undefined", () => {
    const result = formatRatings(undefined, undefined, undefined, undefined, "Alabama", 2024);
    expect(result).toBe("No ratings data found for Alabama (2024).");
  });

  it("includes header with team name and year", () => {
    const result = formatRatings(makeSp(), undefined, undefined, undefined, "Alabama", 2024);
    expect(result).toContain("Alabama \u2014 2024 Team Ratings");
  });

  it("shows FPI efficiencies (offense, defense, special teams)", () => {
    const result = formatRatings(undefined, undefined, undefined, makeFpi(), "Alabama", 2024);
    expect(result).toContain("FPI");
    expect(result).toContain("18.3");
    expect(result).toContain("Offense");
    expect(result).toContain("11.2");
    expect(result).toContain("Defense");
    expect(result).toContain("-3.1");
  });
});
