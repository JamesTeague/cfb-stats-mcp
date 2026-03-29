import type { Matchup, MatchupGame } from "cfbd";

const SEPARATOR = "\u2500".repeat(40);
const LABEL_COL_WIDTH = 24;
const VALUE_COL_WIDTH = 16;

function score(v: number | null): string {
  return v != null ? String(v) : "\u2014";
}

function row(label: string, value: string): string {
  return "  " + label.padEnd(LABEL_COL_WIDTH) + value;
}

function recordStr(wins1: number, wins2: number, ties: number): string {
  return `${wins1}-${wins2}-${ties}`;
}

function seriesLabel(
  wins1: number,
  wins2: number,
  team1: string,
  team2: string,
): string {
  if (wins1 > wins2) return `(${team1} leads)`;
  if (wins2 > wins1) return `(${team2} leads)`;
  return "(Series tied)";
}

interface VenueRecord {
  team1Wins: number;
  team2Wins: number;
  ties: number;
}

interface WindowStats {
  team1Wins: number;
  team2Wins: number;
  ties: number;
  atTeam1Home: VenueRecord;
  atTeam2Home: VenueRecord;
  neutral: VenueRecord;
}

function computeWindow(
  games: MatchupGame[],
  team1: string,
  team2: string,
): WindowStats {
  const stats: WindowStats = {
    team1Wins: 0,
    team2Wins: 0,
    ties: 0,
    atTeam1Home: { team1Wins: 0, team2Wins: 0, ties: 0 },
    atTeam2Home: { team1Wins: 0, team2Wins: 0, ties: 0 },
    neutral: { team1Wins: 0, team2Wins: 0, ties: 0 },
  };

  const t1Lower = team1.toLowerCase();

  for (const g of games) {
    // Determine venue bucket
    let venue: VenueRecord;
    if (g.neutralSite) {
      venue = stats.neutral;
    } else if (g.homeTeam.toLowerCase() === t1Lower) {
      venue = stats.atTeam1Home;
    } else {
      venue = stats.atTeam2Home;
    }

    if (g.winner == null) {
      stats.ties++;
      venue.ties++;
      continue;
    }

    if (g.winner.toLowerCase() === t1Lower) {
      stats.team1Wins++;
      venue.team1Wins++;
    } else {
      stats.team2Wins++;
      venue.team2Wins++;
    }
  }

  return stats;
}

function formatGameLine(g: MatchupGame): string {
  if (g.winner == null) {
    // Tie
    const venue = g.neutralSite
      ? `Neutral \u2014 ${g.venue ?? "TBD"}`
      : `@ ${g.homeTeam}`;
    return `  ${g.season}  ${g.homeTeam} ${score(g.homeScore)}, ${g.awayTeam} ${score(g.awayScore)} (Tie)    ${venue}`;
  }

  const isWinnerHome = g.winner.toLowerCase() === g.homeTeam.toLowerCase();
  const loser = isWinnerHome ? g.awayTeam : g.homeTeam;
  const winScore = isWinnerHome ? g.homeScore : g.awayScore;
  const loseScore = isWinnerHome ? g.awayScore : g.homeScore;

  const venue = g.neutralSite
    ? `Neutral \u2014 ${g.venue ?? "TBD"}`
    : `@ ${g.homeTeam}`;

  return `  ${g.season}  ${g.winner} ${score(winScore)}, ${loser} ${score(loseScore)}    ${venue}`;
}

function hasGames(v: VenueRecord): boolean {
  return v.team1Wins + v.team2Wins + v.ties > 0;
}

function formatVenueBlock(
  label: string,
  team1: string,
  team2: string,
  stats: WindowStats,
): string[] {
  const lines: string[] = [];
  lines.push(`Venue Breakdown \u2014 ${label} (${team1}-${team2})`);
  if (hasGames(stats.atTeam1Home)) {
    lines.push(row(`@ ${team1}`, recordStr(stats.atTeam1Home.team1Wins, stats.atTeam1Home.team2Wins, stats.atTeam1Home.ties)));
  }
  if (hasGames(stats.atTeam2Home)) {
    lines.push(row(`@ ${team2}`, recordStr(stats.atTeam2Home.team1Wins, stats.atTeam2Home.team2Wins, stats.atTeam2Home.ties)));
  }
  if (hasGames(stats.neutral)) {
    lines.push(row("Neutral", recordStr(stats.neutral.team1Wins, stats.neutral.team2Wins, stats.neutral.ties)));
  }
  return lines;
}

export function formatHeadToHead(
  matchup: Matchup,
  team1: string,
  team2: string,
  hasYearRange: boolean,
): string {
  if (
    matchup.team1Wins === 0 &&
    matchup.team2Wins === 0 &&
    matchup.ties === 0 &&
    matchup.games.length === 0
  ) {
    return `No matchup history found for ${team1} vs ${team2}.`;
  }

  // Sort games by season descending (most recent first)
  const sortedGames = [...matchup.games].sort(
    (a, b) => b.season - a.season,
  );

  const sections: string[][] = [];

  if (hasYearRange) {
    // Year-range mode
    const yearRange =
      sortedGames.length > 0
        ? `${sortedGames[sortedGames.length - 1].season}-${sortedGames[0].season}`
        : "Series";
    const header = `${team1} vs ${team2} \u2014 ${yearRange} Series`;
    sections.push([header, SEPARATOR, ""]);

    const allStats = computeWindow(sortedGames, team1, team2);
    const label = seriesLabel(
      allStats.team1Wins,
      allStats.team2Wins,
      team1,
      team2,
    );

    sections.push([
      "Series Record",
      row(
        "Overall",
        `${recordStr(allStats.team1Wins, allStats.team2Wins, allStats.ties)}  ${label}`,
      ),
    ]);

    sections.push(formatVenueBlock("Overall", team1, team2, allStats));

    const gameLines = ["Game Results"];
    for (const g of sortedGames) {
      gameLines.push(formatGameLine(g));
    }
    sections.push(gameLines);
  } else {
    // All-time mode
    const header = `${team1} vs ${team2} \u2014 All-Time Series`;
    sections.push([header, SEPARATOR, ""]);

    // All-time record from API
    const allTimeLabel = seriesLabel(
      matchup.team1Wins,
      matchup.team2Wins,
      team1,
      team2,
    );
    const recordLines = ["Series Record"];
    recordLines.push(
      row(
        "All-Time",
        `${recordStr(matchup.team1Wins, matchup.team2Wins, matchup.ties)}  ${allTimeLabel}`,
      ),
    );

    // Windowed records
    const last10 = sortedGames.slice(0, 10);
    const last5 = sortedGames.slice(0, 5);

    if (last10.length > 0) {
      const last10Stats = computeWindow(last10, team1, team2);
      recordLines.push(
        row(
          "Last 10",
          recordStr(last10Stats.team1Wins, last10Stats.team2Wins, last10Stats.ties),
        ),
      );
    }
    if (last5.length > 0) {
      const last5Stats = computeWindow(last5, team1, team2);
      recordLines.push(
        row(
          "Last 5",
          recordStr(last5Stats.team1Wins, last5Stats.team2Wins, last5Stats.ties),
        ),
      );
    }
    sections.push(recordLines);

    // Venue breakdowns
    if (sortedGames.length > 0) {
      const allTimeStats = computeWindow(sortedGames, team1, team2);
      sections.push(
        formatVenueBlock("All-Time", team1, team2, allTimeStats),
      );
    }
    if (last10.length > 0) {
      const last10Stats = computeWindow(last10, team1, team2);
      sections.push(
        formatVenueBlock("Last 10", team1, team2, last10Stats),
      );
    }

    // Individual game results for last 5
    if (last5.length > 0) {
      const gameLines = ["Last 5 Results"];
      for (const g of last5) {
        gameLines.push(formatGameLine(g));
      }
      sections.push(gameLines);
    }
  }

  return sections.map((s) => s.join("\n")).join("\n\n");
}
