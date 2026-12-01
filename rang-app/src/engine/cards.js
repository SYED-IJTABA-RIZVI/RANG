// Card primitives and seating helpers.
// Ranks are numeric: 2-10, then J=11, Q=12, K=13, A=14 (so comparison is just `>`).

export const SUITS = ['S', 'H', 'D', 'C'];
export const SUIT_SYMBOL = { H: '♥', D: '♦', C: '♣', S: '♠' };
export const SUIT_NAME = { H: 'Hearts', D: 'Diamonds', C: 'Clubs', S: 'Spades' };

// Face-card labels; number cards just use their number.
const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = (rank) => RANK_LABEL[rank] ?? String(rank);

/** Build a card; the id (e.g. "SA", "H10") is unique per card and used as a key/asset name. */
export const makeCard = (suit, rank) => ({ suit, rank, id: `${suit}${rankLabel(rank)}` });

/** A fresh, ordered 52-card deck. */
export function createDeck() {
  const deck = [];
  for (const s of SUITS) for (let r = 2; r <= 14; r++) deck.push(makeCard(s, r));
  return deck;
}

/** Fisher-Yates shuffle; returns a new array. `rng` is injectable for deterministic tests. */
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sort for display: grouped by suit, high to low. */
export function sortHand(hand) {
  const order = { S: 0, H: 1, C: 2, D: 3 }; // alternates black/red for readability
  return hand.slice().sort((a, b) => order[a.suit] - order[b.suit] || b.rank - a.rank);
}

// Seats 0-3 go clockwise. Seats 0 & 2 are one team, 1 & 3 the other.
export const teamOf = (seat) => seat % 2;
export const nextSeat = (seat) => (seat + 1) % 4;
export const partnerOf = (seat) => (seat + 2) % 4;
