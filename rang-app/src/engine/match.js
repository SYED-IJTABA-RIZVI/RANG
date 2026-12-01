import { nextSeat } from './cards';
import { startRound } from './round';
import { RangError } from './types';

/** Create a new match: zero scores, random first dealer. */
export function startMatch(config, rng = Math.random) {
  return {
    config,
    scores: [0, 0], // [team 0, team 1]
    rounds: [], // history of completed rounds
    dealer: Math.floor(rng() * 4),
    winnerTeam: null, // set once someone reaches the target
  };
}

/** Deal a fresh round for the match's current dealer. */
export const newRound = (m, rng) => startRound(m.dealer, rng);

/** Apply a finished round to the match; scores change only for a valid result. */
export function applyRoundResult(match, round) {
  if (round.phase !== 'ROUND_COMPLETED' || !round.result || round.trump === null) {
    throw new RangError('ROUND_NOT_COMPLETE', 'Round has no valid result');
  }
  if (match.winnerTeam !== null) throw new RangError('MATCH_OVER', 'Match already completed');

  const r = round.result;
  const scores = [match.scores[0], match.scores[1]];
  scores[r.winnerTeam] += r.points; // round points go to the winning team
  // Bid bonuses can go to either team (even the round loser).
  scores[0] += r.bidBonus[0];
  scores[1] += r.bidBonus[1];

  // Snapshot of the round kept for the history screen.
  const record = {
    roundNo: match.rounds.length + 1,
    dealer: round.dealer,
    trumpCaller: round.trumpCaller,
    trump: round.trump,
    tricks: round.tricks,
    result: r,
    scoreAfter: scores,
  };

  const t = match.config.matchTarget;
  let winnerTeam = null;
  if (scores[0] >= t || scores[1] >= t) {
    // Both teams can reach the target together (bid bonuses): higher score wins,
    // an exact tie goes to the team that won the deciding round.
    winnerTeam = scores[0] === scores[1] ? r.winnerTeam : scores[0] > scores[1] ? 0 : 1;
  }
  // Dealer rotates to the next seat for the following round.
  return { ...match, scores, rounds: [...match.rounds, record], dealer: nextSeat(round.dealer), winnerTeam };
}
