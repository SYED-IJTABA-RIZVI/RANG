import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { SUIT_SYMBOL } from '../../engine/cards';
import { loadHistory } from '../../firebase/history';
import { useAuth } from '../../store/authStore';
import { useStyles } from '../../ui/theme';
/** Lists past matches (newest first); tap one to expand its round-by-round results. */
export default function History() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const user = useAuth((s) => s.user);
  // `items` is null while loading, then the array of saved matches.
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  // Id of the expanded match card (only one at a time).
  const [open, setOpen] = useState(null);
  // Load history for the signed-in user (Firestore or device storage).
  useEffect(() => {
    if (!user) return;
    loadHistory(user)
      .then(setItems)
      .catch((e) => {
        setError(e?.message ?? 'Could not load history');
        setItems([]);
      });
  }, [user?.uid]);
  // Guard for the moment right after sign-out.
  if (!user) return null;
  return (
    <Screen style={styles.safe}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Match history</Text>
        <View style={{ width: 50 }} />
      </View>
      {items === null ? (
        <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          ListEmptyComponent={<Text style={styles.empty}>{error || 'No matches yet. Play one!'}</Text>}
          renderItem={({ item, index }) => {
            // Team 0 = the player, so winnerTeam 0 means they won.
            const won = item.winnerTeam === 0;
            // winnerTeam is null for matches that were abandoned before anyone reached the target.
            const done = item.winnerTeam !== null;
            return (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50)} layout={LinearTransition}>
                <Pressable onPress={() => setOpen(open === item.id ? null : item.id)} style={styles.card}>
                  <View style={styles.row}>
                    <Text style={[styles.result, { color: !done ? colors.muted : won ? colors.green : colors.red }]}>
                      {!done ? 'Unfinished' : won ? 'Won' : 'Lost'}
                    </Text>
                    <Text style={styles.score}>
                      {item.scores[0]} – {item.scores[1]}
                    </Text>
                    <Text style={styles.date}>{new Date(item.startedAt).toLocaleDateString()}</Text>
                  </View>
                  <Text style={styles.meta}>
                    {item.rounds.length} rounds · target {item.config.matchTarget}
                    {item.rounds.some((r) => r.court) ? ' · Court!' : ''}
                  </Text>
                  {open === item.id && (
                    <View style={{ marginTop: 8, gap: 4 }}>
                      {item.rounds.map((r) => (
                        <Text key={r.roundNo} style={styles.round}>
                          R{r.roundNo} · Rang {SUIT_SYMBOL[r.trump]} · {item.players[r.trumpCaller]?.name} called ·{' '}
                          {r.tricksWon[0]}–{r.tricksWon[1]} tricks ·{' '}
                          <Text style={{ color: r.winnerTeam === 0 ? colors.green : colors.red }}>
                            {r.winnerTeam === 0 ? 'you' : 'them'} +{r.points}
                            {r.court ? ' Court' : r.earlyWin ? ' 7-straight' : ''}
                          </Text>
                        </Text>
                      ))}
                    </View>
                  )}
                </Pressable>
              </Animated.View>
            );
          }}
        />
      )}
    </Screen>
  );
}
// Screen styles from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
    back: { color: colors.gold, fontSize: 17, width: 50 },
    title: { color: colors.text, fontSize: 18, fontWeight: '800' },
    empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
    card: { backgroundColor: colors.panel, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    result: { fontWeight: '800', fontSize: 16 },
    score: { color: colors.text, fontSize: 20, fontWeight: '800' },
    date: { color: colors.muted, fontSize: 12 },
    meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
    round: { color: colors.text, fontSize: 12 },
  });
