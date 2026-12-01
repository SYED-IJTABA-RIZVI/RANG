// Game store (zustand): orchestrates a whole match between the human (seat 0) and three bots.
// It drives the pure engine (src/engine) step by step, adds timing/animation stages and sounds,
// and saves history. The UI only reads this state and calls the actions at the bottom.
import { create } from 'zustand';
import { play, playDeal } from '../audio/sound';
import { botBid, botChooseCard, botChooseTrump, botDelay } from '../ai/bot';
import { applyRoundResult, newRound, startMatch } from '../engine/match';
import { chooseTrump, currentTrickWinner, placeBid, playCard as enginePlay, resolveTrick } from '../engine/round';
import { saveMatch, serializeMatch } from '../firebase/history';
// Promise-based delay used to pace animations and bot turns.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Module-level state that does not need to trigger re-renders:
// `token` is bumped whenever a match starts/quits; every async loop captures the token it started
// with and stops (via alive()) if it no longer matches, so stale loops never touch a new match.
let token = 0;
// User who owns the current match (for saving history).
let owner = null;
// Unique id of the current match document.
let matchId = '';
// Match start time (ms).
let startedAt = 0;
export const useGame = create((set, get) => {
  // True while the loop that captured `t` is still the current one.
  const alive = (t) => t === token;
  /** Play a card and make the matching sound (a trump cut gets its own). */
  function playCard(r, seat, id, cfg) {
    const next = enginePlay(r, seat, id, cfg);
    const card = next.currentTrick[next.currentTrick.length - 1].card;
    const led = next.currentTrick[0].card.suit;
    // A "cut" = off-suit trump played on a trick; it gets a distinct sound.
    const cut = next.currentTrick.length > 1 && card.suit !== led && next.trumpRevealed && card.suit === next.trump;
    play(cut ? 'cut' : 'play');
    return next;
  }
  /** Save the match after each round (errors are logged, never thrown into gameplay). */
  async function persist() {
    const m = get().match;
    if (!m || !owner) return;
    try {
      await saveMatch(owner, serializeMatch(matchId, owner, startedAt, m));
    } catch (e) {
      console.warn('Could not save match history', e);
    }
  }
  /**
   * Start a new round: shuffle animation -> deal 5 cards -> trump selection.
   * `stage` is a UI-facing step name (shuffling, dealing1, trump, bidding, dealing2, playing, trickDone,
   * roundDone, matchDone); screens render different overlays per stage.
   */
  async function beginRound(t) {
    const match = get().match;
    if (!match) return;
    set({ stage: 'shuffling', round: null, sweepTo: null, trickWinnerSeat: null, trickNo: 0 });
    play('shuffle');
    await sleep(1400);
    if (!alive(t)) return;
    const round = newRound(match);
    set({ round, stage: 'dealing1' });
    playDeal(20, 55);
    await sleep(1300);
    if (!alive(t)) return;
    // Human is the trump caller: wait for pickTrump(). Otherwise the bot picks after a short pause.
    if (round.trumpCaller === 0) {
      set({ stage: 'trump' });
      return;
    }
    await sleep(700);
    if (!alive(t)) return;
    await applyTrump(botChooseTrump(round.hands[round.trumpCaller]), t);
  }
  /** Apply the chosen trump to the engine, then continue to bidding or the full deal. */
  async function applyTrump(suit, t) {
    const { round, match } = get();
    if (!round || !match) return;
    play('trump');
    const next = chooseTrump(round, round.trumpCaller, suit, match.config);
    set({ round: next, stage: next.phase === 'BIDDING' ? 'bidding' : 'dealing2' });
    await afterTrumpOrBid(t);
  }
  /** Run bot bids until it is the human's turn, then deal the rest and start play. */
  async function afterTrumpOrBid(t) {
    for (;;) {
      if (!alive(t)) return;
      const { round, match } = get();
      if (!round || !match) return;
      if (round.phase !== 'BIDDING') break;
      if (round.turn === 0) {
        play('turn', 0.6);
        return; // human bids via bid()
      }
      await sleep(900);
      if (!alive(t)) return;
      const s = get().round;
      const seat = s.turn;
      // Under hidden rang a bot only knows trump if its own team called it.
      const knows = s.trumpRevealed || seat % 2 === s.trumpCaller % 2;
      play('select', 0.8);
      set({ round: placeBid(s, seat, botBid(s.hands[seat], knows ? s.trump : null)) });
    }
    // All bids in: deal the remaining 8 cards, then start the play loop.
    set({ stage: 'dealing2' });
    setTimeout(() => alive(t) && playDeal(32, 42), 500);
    await sleep(1700);
    if (!alive(t)) return;
    set({ stage: 'playing' });
    await loop(t);
  }
  /**
   * Main play loop. Repeats until it needs the human (returns) or the round ends:
   *  - PLAYING: human turn -> stop and wait; bot turn -> think, then play a card.
   *  - TRICK_COMPLETED: show the winner, sweep cards to them, resolve the trick.
   *  - ROUND_COMPLETED: apply the score to the match and show the round/match result.
   */
  async function loop(t) {
    for (;;) {
      if (!alive(t)) return;
      const { match } = get();
      let r = get().round;
      if (!r || !match) return;
      const cfg = match.config;
      if (r.phase === 'PLAYING') {
        if (r.turn === 0) {
          play('turn', 0.6);
          return; // wait for the human
        }
        await sleep(botDelay());
        if (!alive(t)) return;
        r = get().round;
        set({ round: playCard(r, r.turn, botChooseCard(r, r.turn), cfg) });
        continue;
      }
      if (r.phase === 'TRICK_COMPLETED') {
        const winner = currentTrickWinner(r);
        set({ stage: 'trickDone', trickWinnerSeat: winner });
        play(winner % 2 === 0 ? 'trickWin' : 'trickLose');
        await sleep(1100);
        if (!alive(t)) return;
        // Animate the four cards flying toward the winner before they are removed.
        set({ sweepTo: winner });
        await sleep(450);
        if (!alive(t)) return;
        set((s) => ({
          round: resolveTrick(get().round, cfg),
          sweepTo: null,
          trickWinnerSeat: null,
          trickNo: s.trickNo + 1,
          stage: 'playing',
        }));
        continue;
      }
      if (r.phase === 'ROUND_COMPLETED') {
        await sleep(500);
        if (!alive(t)) return;
        // Team 0 is the human's team (seats 0 and 2), so winnerTeam 0 means a win.
        const next = applyRoundResult(match, r);
        set({ match: next, stage: next.winnerTeam === null ? 'roundDone' : 'matchDone' });
        if (next.winnerTeam === null) play(r.result.winnerTeam === 0 ? 'roundWin' : 'roundLose');
        else play(next.winnerTeam === 0 ? 'matchWin' : 'matchLose');
        void persist();
        return;
      }
      return;
    }
  }
  return {
    // ---- public state & actions used by the UI ----
    match: null,
    round: null,
    stage: 'idle',
    trickWinnerSeat: null,
    sweepTo: null,
    trickNo: 0,
    meta: null,
    /** Begin a fresh match with the given rules for `user`. */
    newMatch(config, user) {
      token++;
      owner = user;
      matchId = `${user.uid}-${Date.now()}`;
      startedAt = Date.now();
      set({ match: startMatch(config), round: null, meta: { id: matchId, startedAt } });
      void beginRound(token);
    },
    /** Human chooses trump (only valid in the 'trump' stage). */
    pickTrump(suit) {
      if (get().stage !== 'trump') return;
      void applyTrump(suit, token);
    },
    /** Human places a bid; ignored unless it really is their bidding turn. */
    bid(n) {
      const { round, stage } = get();
      if (!round || stage !== 'bidding' || round.phase !== 'BIDDING' || round.turn !== 0) return;
      play('select');
      set({ round: placeBid(round, 0, n) });
      void afterTrumpOrBid(token);
    },
    /** Human plays a card; guards make taps outside their turn harmless. */
    playHuman(cardId) {
      const { round, match, stage } = get();
      if (!round || !match || stage !== 'playing' || round.phase !== 'PLAYING' || round.turn !== 0) return;
      set({ round: playCard(round, 0, cardId, match.config) });
      void loop(token);
    },
    /** Continue after the round-result overlay. */
    nextRound() {
      if (get().stage !== 'roundDone') return;
      void beginRound(token);
    },
    /** Abandon the match; bumping the token cancels any running async loops. */
    quit() {
      token++;
      set({ match: null, round: null, stage: 'idle', sweepTo: null, trickWinnerSeat: null });
    },
  };
});
