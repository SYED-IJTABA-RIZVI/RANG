import { RangError } from './types';
/** Cards a player may legally play given the led suit (null = leading). */
export function legalCards(hand, ledSuit) {
  if (!ledSuit) return hand;
  const follow = hand.filter((c) => c.suit === ledSuit);
  return follow.length ? follow : hand;
}
/** Highest trump wins; otherwise highest card of the led suit. */
export function trickWinner(plays, trump) {
  if (plays.length === 0) throw new RangError('EMPTY_TRICK', 'Trick has no cards');
  const led = plays[0].card.suit;
  let best = plays[0];
  for (const p of plays.slice(1)) {
    const b = best.card;
    const c = p.card;
    const bT = trump !== null && b.suit === trump;
    const cT = trump !== null && c.suit === trump;
    if (cT && !bT) best = p;
    else if (cT === bT && c.suit === b.suit && c.rank > b.rank) best = p;
    else if (!cT && !bT && c.suit === led && b.suit !== led) best = p; // unreachable safeguard
  }
  return best.seat;
}
