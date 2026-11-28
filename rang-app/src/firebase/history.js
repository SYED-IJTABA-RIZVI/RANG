import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { getDb } from './client';
export function playerNames(userName) {
  return [
    { seat: 0, name: userName, team: 0, bot: false },
    { seat: 1, name: 'Zara', team: 1, bot: true },
    { seat: 2, name: 'Kabir', team: 0, bot: true },
    { seat: 3, name: 'Mira', team: 1, bot: true },
  ];
}
export function serializeMatch(id, user, startedAt, m) {
  return {
    id,
    uid: user.uid,
    startedAt,
    endedAt: m.winnerTeam === null ? null : Date.now(),
    config: m.config,
    players: playerNames(user.name),
    scores: m.scores,
    winnerTeam: m.winnerTeam,
    rounds: m.rounds.map((r) => ({
      roundNo: r.roundNo,
      dealer: r.dealer,
      trumpCaller: r.trumpCaller,
      trump: r.trump,
      tricks: r.tricks.map((t) => ({
        leader: t.leader,
        winner: t.winner,
        plays: t.plays.map((p) => ({ seat: p.seat, card: p.card.id })),
      })),
      tricksWon: r.result.tricksWon,
      bids: r.result.bids,
      bidBonus: r.result.bidBonus,
      winnerTeam: r.result.winnerTeam,
      points: r.result.points,
      court: r.result.court,
      earlyWin: r.result.earlyWin,
      scoreAfter: r.scoreAfter,
    })),
  };
}
const localKey = (uid) => `rang.history.${uid}`;
/** Save (insert/overwrite) a match. Firestore for signed-in users, device storage otherwise. */
export async function saveMatch(user, match) {
  if (user.local) {
    const all = await loadLocal(user.uid);
    const next = [match, ...all.filter((x) => x.id !== match.id)];
    await AsyncStorage.setItem(localKey(user.uid), JSON.stringify(next.slice(0, 50)));
    return;
  }
  const db = getDb();
  if (!db) return;
  await setDoc(doc(db, 'matches', match.id), match);
}
async function loadLocal(uid) {
  const raw = await AsyncStorage.getItem(localKey(uid));
  return raw ? JSON.parse(raw) : [];
}
export async function loadHistory(user) {
  if (user.local) return loadLocal(user.uid);
  const db = getDb();
  if (!db) return [];
  // Sorted client-side so no composite Firestore index is required.
  const snap = await getDocs(query(collection(db, 'matches'), where('uid', '==', user.uid)));
  return snap.docs.map((d) => d.data()).sort((a, b) => b.startedAt - a.startedAt);
}
