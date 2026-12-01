import { partnerOf, teamOf } from '../engine/cards';
import { trickWinner } from '../engine/rules';
import { effectiveTrump, legalFor } from '../engine/round';

// Simple heuristic AI for the computer-controlled seats. It only uses information
// a real player at that seat would have (e.g. it cannot see hidden trump of the other team).

/** Pick trump from the first five cards: most cards, then honours. */
export function botChooseTrump(hand) {
  const score = { H: 0, D: 0, C: 0, S: 0 };
  // Each card is worth 10; J/Q/K/A add a small honour bonus (J=+3 ... A=+6).
  for (const c of hand) score[c.suit] += 10 + (c.rank >= 11 ? c.rank - 8 : 0);
  // Return the suit with the highest score.
  return Object.keys(score).sort((a, b) => score[b] - score[a])[0];
}

// Lowest / highest-ranked card in a non-empty list.
const low = (cs) => cs.reduce((m, c) => (c.rank < m.rank ? c : m));
const high = (cs) => cs.reduce((m, c) => (c.rank > m.rank ? c : m));

/** What this seat is allowed to know about trump (hidden rang aware). */
function knownTrump(s, seat) {
  if (effectiveTrump(s)) return s.trump; // already revealed to everyone
  // Hidden: only the caller's team knows which suit was chosen.
  return teamOf(seat) === teamOf(s.trumpCaller) ? s.trump : null;
}

/** Choose which card id this bot plays. */
export function botChooseCard(s, seat) {
  const legal = legalFor(s, seat);
  if (legal.length === 1) return legal[0].id; // forced move
  const trump = knownTrump(s, seat);
  const hand = s.hands[seat];
  const trick = s.currentTrick;

  // --- Leading a trick ---
  if (trick.length === 0) {
    // Lead: prefer an Ace/King of a non-trump suit, else lowest of the longest suit.
    const nonTrump = legal.filter((c) => c.suit !== trump);
    const pool = nonTrump.length ? nonTrump : legal;
    const honours = pool.filter((c) => c.rank >= 13);
    if (honours.length) return high(honours).id;
    // Count cards per suit to find the longest suit.
    const counts = new Map();
    for (const c of hand) counts.set(c.suit, (counts.get(c.suit) ?? 0) + 1);
    const longest = pool.reduce((m, c) => (counts.get(c.suit) > counts.get(m.suit) ? c : m));
    return low(pool.filter((c) => c.suit === longest.suit)).id;
  }

  // --- Following ---
  const winning = trickWinner(trick, effectiveTrump(s)); // seat currently winning
  const partnerWinning = winning === partnerOf(seat);
  const led = trick[0].card.suit;
  const winCard = trick.find((p) => p.seat === winning).card;
  // Would card `c` take the lead in the trick right now?
  const beats = (c) => {
    if (c.suit === winCard.suit) return c.rank > winCard.rank;
    return trump !== null && c.suit === trump && winCard.suit !== trump;
  };
  const spare = legal.filter((c) => c.suit !== trump); // cards we would rather not waste trump on
  // Partner is winning: do not overtake, just throw away a low card.
  if (partnerWinning) return low(spare.length ? spare : legal).id;
  // Otherwise win as cheaply as possible if we can.
  const winners = legal.filter(beats);
  if (winners.length) return low(winners).id;
  void led;
  // Cannot win: discard the lowest card.
  return low(spare.length ? spare : legal).id;
}

/** Random "thinking" delay (ms) so bot moves feel natural. */
export const botDelay = () => 550 + Math.random() * 350;

/**
 * Bid (expected tricks over the full 13 cards) from the first five cards.
 * `trump` may be null when the bidder is not allowed to know it (hidden rang).
 */
export function botBid(hand, trump) {
  let strength = 0;
  for (const c of hand) {
    // Trump cards are strong, scaling with rank; plain-suit strength comes mostly from A/K/Q.
    if (trump && c.suit === trump) strength += 0.55 + ((c.rank - 2) / 12) * 0.7;
    else strength += c.rank === 14 ? 0.6 : c.rank === 13 ? 0.3 : c.rank === 12 ? 0.15 : 0.04;
  }
  // Scale 5-card strength up to a 13-card estimate (empirically tuned), clamp to 0-9.
  return Math.max(0, Math.min(9, Math.round(strength * 1.9 - 0.5)));
}
