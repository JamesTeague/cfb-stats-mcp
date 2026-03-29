import { describe, expect, it } from "vitest";
import { formatHeadToHead } from "./head-to-head-formatter.js";
import type { Matchup, MatchupGame } from "cfbd";

function makeGame(overrides?: Partial<MatchupGame>): MatchupGame {
  return {
    season: 2024,
    week: 13,
    seasonType: "regular",
    date: "2024-11-30T00:00:00.000Z",
    neutralSite: false,
    venue: "Bryant-Denny Stadium",
    homeTeam: "Alabama",
    homeScore: 28,
    awayTeam: "Auburn",
    awayScore: 14,
    winner: "Alabama",
    ...overrides,
  };
}

function makeMatchup(overrides?: Partial<Matchup>): Matchup {
  return {
    team1: "Alabama",
    team2: "Auburn",
    team1Wins: 49,
    team2Wins: 37,
    ties: 1,
    games: [],
    ...overrides,
  };
}

describe("formatHeadToHead", () => {
  it("shows all-time series record from API fields", () => {
    const matchup = makeMatchup({ team1Wins: 49, team2Wins: 37, ties: 1 });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("49-37-1");
    expect(result).toContain("Alabama leads");
  });

  it("shows last-10 and last-5 windowed records when no year range", () => {
    const games: MatchupGame[] = [];
    for (let i = 0; i < 12; i++) {
      games.push(
        makeGame({
          season: 2024 - i,
          winner: i % 3 === 0 ? "Auburn" : "Alabama",
          homeTeam: i % 2 === 0 ? "Alabama" : "Auburn",
          awayTeam: i % 2 === 0 ? "Auburn" : "Alabama",
        }),
      );
    }
    const matchup = makeMatchup({ games });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("Last 10");
    expect(result).toContain("Last 5");
  });

  it("shows venue breakdown with W-L record at each venue", () => {
    const games: MatchupGame[] = [
      makeGame({ season: 2024, homeTeam: "Alabama", awayTeam: "Auburn", winner: "Alabama", neutralSite: false }),
      makeGame({ season: 2023, homeTeam: "Auburn", awayTeam: "Alabama", winner: "Alabama", neutralSite: false }),
      makeGame({ season: 2022, homeTeam: "Alabama", awayTeam: "Auburn", winner: "Auburn", neutralSite: false }),
    ];
    const matchup = makeMatchup({ games, team1Wins: 2, team2Wins: 1, ties: 0 });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    // Header shows team order
    expect(result).toContain("(Alabama-Auburn)");
    // @ Alabama: Alabama 1 win, Auburn 1 win = 1-1-0
    expect(result).toContain("@ Alabama");
    expect(result).toContain("1-1-0");
    // @ Auburn: Alabama 1 win, Auburn 0 wins = 1-0-0
    expect(result).toContain("@ Auburn");
    expect(result).toContain("1-0-0");
  });

  it("shows individual game results for last 5", () => {
    const games: MatchupGame[] = [];
    for (let i = 0; i < 6; i++) {
      games.push(
        makeGame({
          season: 2024 - i,
          homeScore: 28 - i,
          awayScore: 14 + i,
          winner: i < 3 ? "Alabama" : "Auburn",
        }),
      );
    }
    const matchup = makeMatchup({ games });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    // Should show individual game lines for last 5
    expect(result).toContain("2024");
    expect(result).toContain("2023");
    expect(result).toContain("2022");
    expect(result).toContain("2021");
    expect(result).toContain("2020");
  });

  it("shows all games in range when year range is set", () => {
    const games: MatchupGame[] = [];
    for (let i = 0; i < 8; i++) {
      games.push(
        makeGame({
          season: 2024 - i,
          winner: i % 2 === 0 ? "Alabama" : "Auburn",
        }),
      );
    }
    const matchup = makeMatchup({ games });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", true);
    // Year range mode should show all games
    for (let i = 0; i < 8; i++) {
      expect(result).toContain(String(2024 - i));
    }
    // Should NOT show "Last 10" / "Last 5" windows
    expect(result).not.toContain("Last 10");
    expect(result).not.toContain("Last 5");
  });

  it("returns empty state for empty games array", () => {
    const matchup = makeMatchup({ team1Wins: 0, team2Wins: 0, ties: 0, games: [] });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("No matchup history found");
  });

  it("handles ties in game results (winner is null)", () => {
    const games: MatchupGame[] = [
      makeGame({ season: 2024, winner: null, homeScore: 21, awayScore: 21 }),
    ];
    const matchup = makeMatchup({ games, ties: 1 });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("Tie");
  });

  it("shows series tied label when records are equal", () => {
    const matchup = makeMatchup({ team1Wins: 5, team2Wins: 5, ties: 0 });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("Series tied");
  });

  it("handles null scores with em-dash", () => {
    const games: MatchupGame[] = [
      makeGame({ season: 2024, homeScore: null, awayScore: null, winner: "Alabama" }),
    ];
    const matchup = makeMatchup({ games });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("\u2014");
  });

  it("includes header with both team names", () => {
    const matchup = makeMatchup({
      games: [makeGame()],
    });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("Alabama vs Auburn");
  });

  it("shows neutral site games in venue breakdown", () => {
    const games: MatchupGame[] = [
      makeGame({
        season: 2024,
        neutralSite: true,
        venue: "Mercedes-Benz Stadium",
        winner: "Alabama",
      }),
      makeGame({
        season: 2023,
        neutralSite: true,
        venue: "Mercedes-Benz Stadium",
        winner: "Auburn",
      }),
    ];
    const matchup = makeMatchup({ games });
    const result = formatHeadToHead(matchup, "Alabama", "Auburn", false);
    expect(result).toContain("Neutral");
    expect(result).toContain("1-1-0");
  });
});
