// Engine tests: rules, round flow, scoring, full-match simulation and bidding.
import { botBid, botChooseCard, botChooseTrump } from '../../ai/bot';
import { createDeck, makeCard, teamOf } from '../cards';
import { DEFAULT_CONFIG } from '../config';
import { applyRoundResult, newRound, startMatch } from '../match';
import { chooseTrump, computeResult, legalFor, placeBid, playCard, resolveTrick, startRound } from '../round';
import { legalCards, trickWinner } from '../rules';
import { RangError } from '../types';
// Deterministic random-number generator so shuffles (and failures) are reproducible.
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
/** Choose trump and run the bidding with bot bids. */
function startPlay(r, config) {
  r = chooseTrump(r, r.trumpCaller, botChooseTrump(r.hands[r.trumpCaller]), config);
  while (r.phase === 'BIDDING') r = placeBid(r, r.turn, botBid(r.hands[r.turn], r.trump));
  return r;
}
// Build a { seat, card } trick entry from suit, rank and seat.
const play = (suit, rank, seat) => ({ seat, card: makeCard(suit, rank) });
describe('rules', () => {
  test('deck has 52 unique cards', () => {
    expect(new Set(createDeck().map((c) => c.id)).size).toBe(52);
  });
  test('highest led suit wins without trump', () => {
    const t = [play('H', 10, 0), play('H', 13, 1), play('H', 3, 2), play('H', 2, 3)];
    expect(trickWinner(t, 'S')).toBe(1);
  });
  test('off-suit non-trump cannot win', () => {
    const t = [play('H', 3, 0), play('D', 14, 1), play('C', 14, 2), play('H', 4, 3)];
    expect(trickWinner(t, 'S')).toBe(3);
  });
  test('highest trump wins', () => {
    const t = [play('H', 14, 0), play('S', 2, 1), play('S', 9, 2), play('H', 13, 3)];
    expect(trickWinner(t, 'S')).toBe(2);
  });
  test('must follow suit', () => {
    const hand = [makeCard('H', 5), makeCard('S', 9)];
    expect(legalCards(hand, 'H')).toEqual([hand[0]]);
    expect(legalCards(hand, 'D')).toEqual(hand);
  });
});
describe('round flow', () => {
  test('deal 5 then 13', () => {
    const r = startRound(0, seeded(1));
    expect(r.hands.every((h) => h.length === 5)).toBe(true);
    expect(r.trumpCaller).toBe(1);
    const r2 = startPlay(r, DEFAULT_CONFIG);
    expect(r2.hands.every((h) => h.length === 13)).toBe(true);
    expect(new Set(r2.hands.flat().map((c) => c.id)).size).toBe(52);
  });
  test('rejects invalid actions', () => {
    const r = startPlay(startRound(0, seeded(2)), DEFAULT_CONFIG);
    expect(() => playCard(r, 2, r.hands[2][0].id, DEFAULT_CONFIG)).toThrow(RangError);
    expect(() => playCard(r, 1, r.hands[2][0].id, DEFAULT_CONFIG)).toThrow(RangError);
    expect(() => chooseTrump(r, 1, 'H', DEFAULT_CONFIG)).toThrow(RangError);
  });
  test('scoring: normal, early, court', () => {
    const mk = (n0, early) => {
      const arr = [];
      for (let i = 0; i < 13; i++) arr.push(i < n0 ? 0 : 1);
      return early ? arr : arr.reverse();
    };
    expect(computeResult(mk(13, true), DEFAULT_CONFIG).court).toBe(true);
    expect(computeResult(mk(7, true), DEFAULT_CONFIG)).toMatchObject({ earlyWin: true, points: 2 });
    expect(computeResult(mk(7, false), DEFAULT_CONFIG)).toMatchObject({ earlyWin: false, points: 1, winnerTeam: 0 });
  });
});
function playFullRound(seed, config) {
  const rng = seeded(seed);
  let r = startRound(Math.floor(rng() * 4), rng);
  r = startPlay(r, config);
  let guard = 0;
  while (r.phase !== 'ROUND_COMPLETED') {
    if (guard++ > 100) throw new Error('loop');
    for (let i = 0; i < 4; i++) {
      r = playCard(r, r.turn, botChooseCard(r, r.turn), config);
    }
    expect(r.currentTrick).toHaveLength(4);
    r = resolveTrick(r, config);
  }
  return r;
}
// Plays whole matches with bot players to prove the engine never gets stuck or breaks an invariant.
describe('simulation', () => {
  test.each([false, true])('1000 bot rounds stay valid (hiddenRang=%s)', (hidden) => {
    const config = { ...DEFAULT_CONFIG, hiddenRang: hidden };
    for (let i = 0; i < 1000; i++) {
      const r = playFullRound(i + 7, config);
      expect(r.tricks).toHaveLength(13);
      expect(r.tricksWon[0] + r.tricksWon[1]).toBe(13);
      expect(r.hands.every((h) => h.length === 0)).toBe(true);
      const ids = r.tricks.flatMap((t) => t.plays.map((p) => p.card.id));
      expect(new Set(ids).size).toBe(52);
      expect(r.result.points).toBeGreaterThan(0);
      expect(teamOf(r.tricks[0].leader)).toBeDefined();
      expect(legalFor).toBeDefined();
    }
  });
  test('match always terminates', () => {
    for (let i = 0; i < 30; i++) {
      let m = startMatch(DEFAULT_CONFIG, seeded(i));
      let n = 0;
      while (m.winnerTeam === null) {
        if (n++ > 50) throw new Error('no end');
        const rng = seeded(i * 100 + n);
        let r = newRound(m, rng);
        r = startPlay(r, m.config);
        while (r.phase !== 'ROUND_COMPLETED') {
          for (let k = 0; k < 4; k++) r = playCard(r, r.turn, botChooseCard(r, r.turn), m.config);
          r = resolveTrick(r, m.config);
        }
        m = applyRoundResult(m, r);
      }
      expect(Math.max(...m.scores)).toBeGreaterThanOrEqual(m.config.matchTarget);
    }
  });
});
describe('bidding', () => {
  test('bids go in order, validate, then deal the rest', () => {
    let r = chooseTrump(startRound(0, seeded(3)), 1, 'H', DEFAULT_CONFIG);
    expect(r.phase).toBe('BIDDING');
    expect(r.hands.every((h) => h.length === 5)).toBe(true);
    expect(() => placeBid(r, 2, 3)).toThrow(RangError);
    expect(() => placeBid(r, 1, 14)).toThrow(RangError);
    for (const seat of [1, 2, 3, 0]) r = placeBid(r, seat, 2);
    expect(r.phase).toBe('PLAYING');
    expect(r.hands.every((h) => h.length === 13)).toBe(true);
    expect(r.turn).toBe(1);
  });
  test('team bid met gives bonus, including to the losing team', () => {
    const winners = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
    const res = computeResult(winners, DEFAULT_CONFIG, [3, 4, 3, 2]); // team0 bids 6, team1 bids 6
    expect(res.bids).toEqual([6, 6]);
    expect(res.bidMade).toEqual([true, true]);
    expect(res.bidBonus).toEqual([1, 1]);
  });
  test('missed or zero bid gives no bonus; bidding off disables', () => {
    const winners = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
    expect(computeResult(winners, DEFAULT_CONFIG, [8, 0, 0, 0]).bidMade).toEqual([false, false]);
    expect(computeResult(winners, { ...DEFAULT_CONFIG, bidding: false }, [3, 4, 3, 2]).bids).toBeNull();
  });
  test('works with bidding disabled', () => {
    const cfg = { ...DEFAULT_CONFIG, bidding: false };
    const r = chooseTrump(startRound(0, seeded(4)), 1, 'S', cfg);
    expect(r.phase).toBe('PLAYING');
  });
});
