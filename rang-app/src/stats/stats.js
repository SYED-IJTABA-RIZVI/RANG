// Integer percentage helper that avoids dividing by zero.
const pct = (a, b) => (b === 0 ? 0 : Math.round((a / b) * 100));
/**
 * Aggregate lifetime statistics from saved match records (see firebase/history.js).
 * Team 0 is always the human, so `winnerTeam === 0` means the player won.
 */
export function computeStats(all) {
  // Oldest first so streaks are computed in chronological order.
  const sorted = all.slice().sort((a, b) => a.startedAt - b.startedAt);
  // Accumulator for every stat shown on the profile screen.
  const s = {
    matches: 0,
    wins: 0,
    losses: 0,
    winPct: 0,
    rounds: 0,
    roundWins: 0,
    roundWinPct: 0,
    courts: 0,
    courtsAgainst: 0,
    sevenStraights: 0,
    bidsPlaced: 0,
    bidsMade: 0,
    bidPct: 0,
    currentStreak: 0,
    bestStreak: 0,
    perfectWins: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    unfinished: 0,
    recent: [],
  };
  // Running consecutive-win counter.
  let streak = 0;
  // Round-level stats count even for unfinished matches...
  for (const m of sorted) {
    for (const r of m.rounds) {
      s.rounds++;
      const mine = r.winnerTeam === 0;
      if (mine) {
        s.roundWins++;
        if (r.court) s.courts++;
        else if (r.earlyWin) s.sevenStraights++;
      } else if (r.court) s.courtsAgainst++;
      // Our team bid = sum of seat 0 + seat 2 bids; it counts as made if we took at least that many tricks.
      const bid = r.bids?.[0] ?? 0;
      if (bid > 0) {
        s.bidsPlaced++;
        if ((r.tricksWon?.[0] ?? 0) >= bid) s.bidsMade++;
      }
    }
    // ...but match-level stats only count finished matches.
    if (m.winnerTeam === null || m.winnerTeam === undefined) {
      s.unfinished++;
      continue;
    }
    s.matches++;
    s.pointsFor += m.scores[0];
    s.pointsAgainst += m.scores[1];
    if (m.winnerTeam === 0) {
      s.wins++;
      streak++;
      s.bestStreak = Math.max(s.bestStreak, streak);
      // "Perfect" win: the player's team won every round.
      if (m.rounds.every((r) => r.winnerTeam === 0)) s.perfectWins++;
      s.recent.push('W');
    } else {
      s.losses++;
      streak = 0;
      s.recent.push('L');
    }
  }
  s.currentStreak = streak;
  // Keep only the 10 most recent results for the form guide.
  s.recent = s.recent.slice(-10);
  s.winPct = pct(s.wins, s.matches);
  s.roundWinPct = pct(s.roundWins, s.rounds);
  s.bidPct = pct(s.bidsMade, s.bidsPlaced);
  return s;
}
/**
 * Trophy definitions. `value(stats)` returns current progress toward `target`;
 * a trophy is unlocked once value >= target.
 */
export const TROPHIES = [
  { id: 'first_win', title: 'First Victory', icon: '🏅', desc: 'Win a match', target: 1, value: (s) => s.wins },
  { id: 'regular', title: 'Regular', icon: '🎴', desc: 'Finish 10 matches', target: 10, value: (s) => s.matches },
  { id: 'shark', title: 'Card Shark', icon: '🦈', desc: 'Win 5 matches', target: 5, value: (s) => s.wins },
  { id: 'master', title: 'Rang Master', icon: '👑', desc: 'Win 25 matches', target: 25, value: (s) => s.wins },
  {
    id: 'court',
    title: 'Court Crusher',
    icon: '🏆',
    desc: 'Win all 13 tricks in a round',
    target: 1,
    value: (s) => s.courts,
  },
  { id: 'sweep', title: 'Clean Sweep', icon: '🧹', desc: 'Score 5 Courts', target: 5, value: (s) => s.courts },
  {
    id: 'lightning',
    title: 'Lightning Start',
    icon: '⚡',
    desc: 'Win the first 7 tricks of a round',
    target: 1,
    value: (s) => s.sevenStraights + s.courts,
  },
  { id: 'fire', title: 'On Fire', icon: '🔥', desc: 'Win 3 matches in a row', target: 3, value: (s) => s.bestStreak },
  {
    id: 'unstoppable',
    title: 'Unstoppable',
    icon: '🚀',
    desc: 'Win 5 matches in a row',
    target: 5,
    value: (s) => s.bestStreak,
  },
  {
    id: 'caller',
    title: 'Sharp Caller',
    icon: '🎯',
    desc: 'Make your bid 10 times',
    target: 10,
    value: (s) => s.bidsMade,
  },
  {
    id: 'flawless',
    title: 'Flawless',
    icon: '💎',
    desc: 'Win a match without losing a round',
    target: 1,
    value: (s) => s.perfectWins,
  },
  { id: 'warrior', title: 'Round Warrior', icon: '⚔️', desc: 'Win 50 rounds', target: 50, value: (s) => s.roundWins },
];
/** Attach progress (0..1) and unlocked flag to every trophy for display. */
export function trophyStatuses(s) {
  return TROPHIES.map((t) => {
    const v = t.value(s);
    return { ...t, progress: Math.min(1, v / t.target), unlocked: v >= t.target };
  });
}
/** Trophies unlocked by `after` that `before` did not have. */
export function newTrophies(before, after) {
  const had = new Set(
    trophyStatuses(before)
      .filter((t) => t.unlocked)
      .map((t) => t.id),
  );
  return trophyStatuses(after).filter((t) => t.unlocked && !had.has(t.id));
}
// Player rank ladder: [minimum wins, title].
const RANKS = [
  [0, 'Rookie'],
  [1, 'Player'],
  [5, 'Pro'],
  [15, 'Expert'],
  [30, 'Master'],
  [60, 'Legend'],
];
/** Current rank title for a win count, plus the next rank to aim for (null at the top). */
export function rankFor(wins) {
  let i = 0;
  RANKS.forEach(([w], idx) => {
    if (wins >= w) i = idx;
  });
  const next = RANKS[i + 1];
  return { title: RANKS[i][1], next: next ? { title: next[1], wins: next[0] } : null };
}
