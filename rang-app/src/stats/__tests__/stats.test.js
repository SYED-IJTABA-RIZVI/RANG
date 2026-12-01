// Stats tests: build fake match records with the helpers below and check the derived numbers.
import { DEFAULT_CONFIG } from '../../engine/config';
import { computeStats, newTrophies, rankFor, trophyStatuses } from '../stats';
// Factory for a stored round record; pass `over` to override fields.
const round = (over = {}) => ({
  roundNo: 1,
  dealer: 0,
  trumpCaller: 1,
  trump: 'S',
  tricks: [],
  tricksWon: [7, 6],
  bids: null,
  bidBonus: [0, 0],
  winnerTeam: 0,
  points: 1,
  court: false,
  earlyWin: false,
  scoreAfter: [1, 0],
  ...over,
});
// Counter that gives each fake match a unique id and increasing start time.
let n = 0;
// Factory for a stored match: winner team (or null = unfinished), its rounds and final scores.
const match = (winner, rounds, scores = [7, 3]) => ({
  id: 'm' + n,
  uid: 'u',
  startedAt: n++,
  endedAt: winner === null ? null : 1,
  config: DEFAULT_CONFIG,
  players: [],
  scores,
  winnerTeam: winner,
  rounds,
});
describe('stats', () => {
  test('empty history', () => {
    const s = computeStats([]);
    expect(s.matches).toBe(0);
    expect(s.winPct).toBe(0);
    expect(trophyStatuses(s).every((t) => !t.unlocked)).toBe(true);
  });
  test('win rate, rounds, courts, streaks', () => {
    const s = computeStats([
      match(0, [round(), round({ court: true })]),
      match(0, [round({ earlyWin: true }), round({ winnerTeam: 1 })]),
      match(1, [round({ winnerTeam: 1, court: true })]),
      match(0, [round()]),
      match(null, [round()]),
    ]);
    expect(s).toMatchObject({ matches: 4, wins: 3, losses: 1, winPct: 75, unfinished: 1 });
    expect(s.courts).toBe(1);
    expect(s.courtsAgainst).toBe(1);
    expect(s.sevenStraights).toBe(1);
    expect(s.bestStreak).toBe(2);
    expect(s.currentStreak).toBe(1);
    expect(s.perfectWins).toBe(2); // matches 1 and 4 had every round won
    expect(s.recent).toEqual(['W', 'W', 'L', 'W']);
    expect(s.rounds).toBe(7);
  });
  test('bids made', () => {
    const s = computeStats([
      match(0, [
        round({ bids: [5, 4], tricksWon: [7, 6] }), // made
        round({ bids: [8, 0], tricksWon: [7, 6] }), // missed
        round({ bids: [0, 5], tricksWon: [7, 6] }), // no bid
      ]),
    ]);
    expect(s.bidsPlaced).toBe(2);
    expect(s.bidsMade).toBe(1);
    expect(s.bidPct).toBe(50);
  });
  test('trophies unlock and diff', () => {
    const before = computeStats([match(1, [round({ winnerTeam: 1 })])]);
    const after = computeStats([match(1, [round({ winnerTeam: 1 })]), match(0, [round({ court: true })])]);
    const ids = newTrophies(before, after).map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['first_win', 'court', 'lightning', 'flawless']));
    expect(ids).not.toContain('shark');
  });
  test('rank progression', () => {
    expect(rankFor(0).title).toBe('Rookie');
    expect(rankFor(5).title).toBe('Pro');
    expect(rankFor(100).next).toBeNull();
  });
});
