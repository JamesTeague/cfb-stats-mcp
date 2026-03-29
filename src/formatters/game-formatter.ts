import type { Game } from "cfbd";

export function formatGames(games: Game[], team: string): string {
  if (games.length === 0) {
    return `No games found for ${team}.`;
  }

  const sorted = [...games].sort((a, b) => a.week - b.week);
  const season = sorted[0].season;
  const lines: string[] = [];

  lines.push(`${team} ${season} Games (${sorted.length} games)`);
  lines.push("\u2500".repeat(40));

  for (const game of sorted) {
    lines.push(formatGameLine(game, team));
  }

  return lines.join("\n");
}

function formatGameLine(game: Game, team: string): string {
  const isHome = game.homeTeam.toLowerCase() === team.toLowerCase();
  const prefix = isHome ? "vs" : "@";
  const opponent = isHome ? game.awayTeam : game.homeTeam;
  const teamPts = isHome ? game.homePoints : game.awayPoints;
  const oppPts = isHome ? game.awayPoints : game.homePoints;

  const weekLabel = game.seasonType === "postseason"
    ? `Wk ${game.week} (Postseason)`
    : `Wk ${game.week}`;

  const scoreSegment = formatScore(teamPts, oppPts);
  const venueSegment = game.venue != null ? `  (${game.venue})` : "";
  const eloSegment = formatElo(game, isHome);

  return `${weekLabel}  ${prefix} ${opponent}  ${scoreSegment}${venueSegment}${eloSegment}`;
}

function formatScore(
  teamPts: number | null,
  oppPts: number | null,
): string {
  if (teamPts == null || oppPts == null) {
    return "TBD";
  }
  const result = teamPts > oppPts ? "W" : "L";
  return `${result} ${teamPts}-${oppPts}`;
}

function formatElo(game: Game, isHome: boolean): string {
  const preElo = isHome ? game.homePregameElo : game.awayPregameElo;
  const postElo = isHome ? game.homePostgameElo : game.awayPostgameElo;

  if (preElo == null && postElo == null) {
    return "";
  }

  const pre = preElo != null ? String(preElo) : "?";
  const post = postElo != null ? String(postElo) : "?";
  return `  Elo: ${pre}\u2192${post}`;
}
