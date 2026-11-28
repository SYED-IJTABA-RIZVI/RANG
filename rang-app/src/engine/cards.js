export const SUITS = ['S', 'H', 'D', 'C'];
export const SUIT_SYMBOL = { H: '♥', D: '♦', C: '♣', S: '♠' };
export const SUIT_NAME = { H: 'Hearts', D: 'Diamonds', C: 'Clubs', S: 'Spades' };
const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = (rank) => RANK_LABEL[rank] ?? String(rank);
export const makeCard = (suit, rank) => ({ suit, rank, id: `${suit}${rankLabel(rank)}` });
export function createDeck() {
  const deck = [];
  for (const s of SUITS) for (let r = 2; r <= 14; r++) deck.push(makeCard(s, r));
  return deck;
}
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
  const order = { S: 0, H: 1, C: 2, D: 3 };
  return hand.slice().sort((a, b) => order[a.suit] - order[b.suit] || b.rank - a.rank);
}
export const teamOf = (seat) => seat % 2;
export const nextSeat = (seat) => (seat + 1) % 4;
export const partnerOf = (seat) => (seat + 2) % 4;
