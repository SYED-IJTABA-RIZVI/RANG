import { createDeck, nextSeat, shuffle, teamOf } from './cards';
import { legalCards, trickWinner } from './rules';
import { RangError } from './types';

// Round lifecycle (state.phase):
//   TRUMP_SELECTION -> (BIDDING) -> PLAYING <-> TRICK_COMPLETED -> ROUND_COMPLETED
// All functions are pure: they return a new state object and never mutate the input.

/** Shuffle, deal 5 cards each (trump selection state); 8 more are held in reserve. */
export function startRound(dealer, rng = Math.random) {
  const deck = shuffle(createDeck(), rng);
  // Sanity check: guards against a broken shuffle/deck.
  if (deck.length !== 52 || new Set(deck.map((c) => c.id)).size !== 52) {
    throw new RangError('BAD_DECK', 'Deck must hold 52 unique cards');
  }
  const hands = [[], [], [], []];
  const reserve = [[], [], [], []];
  // The player after the dealer calls trump and is dealt first.
  const caller = nextSeat(dealer);
  // Dealing order starting from the caller, going around the table.
  const order = [];
  let s = caller;
  for (let i = 0; i < 4; i++) {
    order.push(s);
    s = nextSeat(s);
  }
  // `k` walks through the deck: first 5 cards per player, then 8 more per player held back.
  let k = 0;
  for (const seat of order) for (let i = 0; i < 5; i++) hands[seat].push(deck[k++]);
  for (const seat of order) for (let i = 0; i < 8; i++) reserve[seat].push(deck[k++]);
  return {
    dealer,
    trumpCaller: caller,
    hands,
    reserve,
    trump: null,
    trumpRevealed: false, // false while trump is hidden (hiddenRang mode)
    bids: [null, null, null, null], // per-seat bid; null = not yet bid
    phase: 'TRUMP_SELECTION',
    turn: caller,
    leader: caller, // who led the current trick
    currentTrick: [], // [{ seat, card }] in play order
    tricks: [], // completed tricks
    tricksWon: [0, 0], // per team
    result: null,
  };
}

/** Trump caller selects trump; remaining 8 cards are dealt and play starts. */
export function chooseTrump(state, seat, suit, config) {
  if (state.phase !== 'TRUMP_SELECTION') throw new RangError('BAD_PHASE', 'Not in trump selection');
  if (seat !== state.trumpCaller) throw new RangError('NOT_CALLER', 'Only the trump caller selects trump');
  const chosen = { ...state, trump: suit, trumpRevealed: !config.hiddenRang };
  // With bidding, everyone bids on their first five cards before the rest are dealt.
  if (config.bidding) return { ...chosen, phase: 'BIDDING', turn: state.trumpCaller };
  return dealRest(chosen);
}

/** Deal the remaining 8 cards each and start play (trump caller leads). */
function dealRest(state) {
  // Merge the held-back reserve into each hand.
  const hands = state.hands.map((h, i) => [...h, ...state.reserve[i]]);
  for (const h of hands) if (h.length !== 13) throw new RangError('BAD_DEAL', 'Each player needs 13 cards');
  return {
    ...state,
    hands,
    reserve: [[], [], [], []],
    phase: 'PLAYING',
    turn: state.trumpCaller,
    leader: state.trumpCaller,
  };
}

/** A player calls how many tricks they expect to win (0 = no call). Order starts at the trump caller. */
export function placeBid(state, seat, bid) {
  if (state.phase !== 'BIDDING') throw new RangError('BAD_PHASE', 'Not in bidding');
  if (seat !== state.turn) throw new RangError('NOT_YOUR_TURN', `Seat ${seat} is not bidding`);
  if (!Number.isInteger(bid) || bid < 0 || bid > 13) throw new RangError('BAD_BID', 'Bid must be 0 to 13');
  const bids = state.bids.slice();
  bids[seat] = bid;
  const next = { ...state, bids, turn: nextSeat(seat) };
  // Once all four seats have bid, deal the rest and start play.
  return bids.every((b) => b !== null) ? dealRest(next) : next;
}

/** Suit of the first card in the current trick, or null if no card has been led yet. */
export const ledSuit = (s) => s.currentTrick[0]?.card.suit ?? null;

/** Cards `seat` may legally play right now. */
export function legalFor(state, seat) {
  return legalCards(state.hands[seat], ledSuit(state));
}

/** The trump that currently counts for winning tricks (null while hidden). */
export const effectiveTrump = (s) => (s.trumpRevealed ? s.trump : null);

/** Play a card from the hand of `seat` into the current trick. */
export function playCard(state, seat, cardId, config) {
  if (state.phase !== 'PLAYING') throw new RangError('BAD_PHASE', 'Cards cannot be played now');
  if (seat !== state.turn) throw new RangError('NOT_YOUR_TURN', `Seat ${seat} is not active`);
  const hand = state.hands[seat];
  const card = hand.find((c) => c.id === cardId);
  if (!card) throw new RangError('NOT_IN_HAND', `${cardId} is not in seat ${seat}'s hand`);
  const led = ledSuit(state);
  if (!legalCards(hand, led).includes(card)) throw new RangError('MUST_FOLLOW_SUIT', 'You must follow suit');

  // Hidden rang: trump is revealed the first time a player cannot follow the led suit.
  let trumpRevealed = state.trumpRevealed;
  if (config.hiddenRang && !trumpRevealed && led && !hand.some((c) => c.suit === led)) trumpRevealed = true;

  // Remove the card from the player's hand (new arrays; state stays immutable).
  const hands = state.hands.map((h, i) => (i === seat ? h.filter((c) => c !== card) : h));
  const currentTrick = [...state.currentTrick, { seat, card }];
  const full = currentTrick.length === 4;
  return {
    ...state,
    hands,
    trumpRevealed,
    currentTrick,
    phase: full ? 'TRICK_COMPLETED' : 'PLAYING',
    // When the trick is full the turn stays put; resolveTrick hands it to the winner.
    turn: full ? seat : nextSeat(seat),
  };
}

/** Winner of the trick currently on the table (valid in TRICK_COMPLETED). */
export function currentTrickWinner(state) {
  return trickWinner(state.currentTrick, effectiveTrump(state));
}

/** Collect the completed trick; start next trick or finish the round. */
export function resolveTrick(state, config) {
  if (state.phase !== 'TRICK_COMPLETED' || state.currentTrick.length !== 4) {
    throw new RangError('BAD_PHASE', 'No completed trick to resolve');
  }
  const winner = currentTrickWinner(state);
  const tricks = [...state.tricks, { leader: state.leader, plays: state.currentTrick, winner }];
  const tricksWon = [state.tricksWon[0], state.tricksWon[1]];
  tricksWon[teamOf(winner)]++;
  // The trick winner leads the next trick.
  const base = { ...state, tricks, tricksWon, currentTrick: [], leader: winner, turn: winner };
  if (tricks.length < 13) return { ...base, phase: 'PLAYING' };
  // 13th trick done: score the round.
  return {
    ...base,
    phase: 'ROUND_COMPLETED',
    result: computeResult(
      tricks.map((t) => t.winner),
      config,
      state.bids,
    ),
  };
}

/**
 * Score a finished round.
 * @param winners seat of the winner of each of the 13 tricks, in order
 * @param bids per-seat bids (null when bidding was not used)
 */
export function computeResult(winners, config, bids = [null, null, null, null]) {
  if (winners.length !== 13) throw new RangError('BAD_ROUND', 'A round has exactly 13 tricks');
  const won = [0, 0];
  for (const w of winners) won[teamOf(w)]++;
  // 13 tricks cannot tie, so whoever has 7+ wins.
  const winnerTeam = won[0] >= 7 ? 0 : 1;
  const court = won[winnerTeam] === 13; // clean sweep
  // Early win: the winning team took each of the first 7 tricks (so it was decided instantly).
  const earlyWin = !court && config.earlyWinBonus > 0 && winners.slice(0, 7).every((w) => teamOf(w) === winnerTeam);
  const points = court ? config.courtBonus : earlyWin ? config.earlyWinBonus : config.normalWinPoints;

  // Team bid = sum of both partners' calls; made when the team takes at least that many tricks.
  const teamBids = [0, 0];
  bids.forEach((b, seat) => (teamBids[teamOf(seat)] += b ?? 0));
  const bidMade = [
    config.bidding && teamBids[0] > 0 && won[0] >= teamBids[0],
    config.bidding && teamBids[1] > 0 && won[1] >= teamBids[1],
  ];
  const bidBonus = [bidMade[0] ? config.bidBonus : 0, bidMade[1] ? config.bidBonus : 0];
  return {
    winnerTeam,
    tricksWon: won,
    court,
    earlyWin,
    points,
    bids: config.bidding ? teamBids : null,
    bidMade,
    bidBonus,
  };
}
