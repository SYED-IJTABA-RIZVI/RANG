// Profile screen: account details, rank, lifetime performance stats and the trophy cabinet.
// Everything is derived from saved match history via stats/stats.js.
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { loadHistory } from '../../firebase/history';
import { computeStats, rankFor, trophyStatuses } from '../../stats/stats';
import { useAuth } from '../../store/authStore';
import { Button } from '../../ui/Overlays';
import { MenuButton } from '../../ui/Drawer';
import { useStyles } from '../../ui/theme';
/** Horizontal progress bar; `value` is 0..1 and the fill animates from empty after `delay` ms. */
function Bar({ value, color, delay = 0 }) {
  const { s: styles } = useStyles(makeStyles);
  // Animated fill fraction.
  const w = useSharedValue(0);
  // Load the user's saved matches once per account.
  useEffect(() => {
    w.value = withDelay(
      delay,
      withTiming(Math.max(0, Math.min(1, value)), { duration: 800, easing: Easing.out(Easing.cubic) }),
    );
  }, [value]);
  // Convert the 0..1 fraction to a CSS percentage width.
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[styles.barFill, { backgroundColor: color }, st]} />
    </View>
  );
}
/** Small stat tile: big value, label and optional sub-label. */
function Tile({ label, value, sub }) {
  const { s: styles } = useStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
      {!!sub && <Text style={styles.tileSub}>{sub}</Text>}
    </View>
  );
}
/** Profile screen component. */
export default function Profile() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const { user, signOut } = useAuth();
  // null while history is loading.
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user) return;
    loadHistory(user)
      .then(setMatches)
      .catch((e) => {
        setError(e?.message ?? 'Could not load your stats');
        setMatches([]);
      });
  }, [user?.uid]);
  if (!user) return null;
  // Derived data: stats -> trophy progress -> unlocked count -> current rank.
  const stats = matches ? computeStats(matches) : null;
  const trophies = stats ? trophyStatuses(stats) : [];
  const unlocked = trophies.filter((t) => t.unlocked).length;
  const rank = rankFor(stats?.wins ?? 0);
  // "Playing since" date, or a dash if the account has no creation time.
  const since = user.since
    ? new Date(user.since).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';
  return (
    <Screen style={styles.safe}>
      <View style={styles.bar}>
        <MenuButton />
        <Text style={styles.title}>Profile</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Back ›</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Animated.View entering={FadeInDown.duration(350)} style={styles.card}>
          <View style={styles.headRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user.name}</Text>
              <View style={styles.badges}>
                <Text style={styles.rank}>★ {rank.title}</Text>
                <Text style={styles.badge}>{user.guest ? 'Guest' : 'Registered'}</Text>
              </View>
            </View>
          </View>
          <View style={styles.details}>
            <Detail label="Email" value={user.email ?? 'No email (guest)'} />
            <Detail
              label="Account"
              value={user.local ? 'On this device only' : user.guest ? 'Guest (cloud)' : 'Cloud account'}
            />
            <Detail label="Playing since" value={since} />
            <Detail label="Player ID" value={user.uid.slice(0, 10)} />
          </View>
          {rank.next && stats && (
            <View style={{ gap: 6 }}>
              <Text style={styles.hint}>
                {rank.next.wins - stats.wins} more win{rank.next.wins - stats.wins === 1 ? '' : 's'} to reach{' '}
                {rank.next.title}
              </Text>
              <Bar value={stats.wins / rank.next.wins} color={colors.gold} />
            </View>
          )}
          {user.guest && (
            <Text style={styles.hint}>
              Guests can lose history on logout. Register to keep your stats across devices.
            </Text>
          )}
        </Animated.View>

        {stats === null ? (
          <ActivityIndicator color={colors.gold} style={{ marginTop: 20 }} />
        ) : (
          <>
            {!!error && <Text style={[styles.hint, { color: colors.red }]}>{error}</Text>}
            <Animated.View entering={FadeInDown.delay(80).duration(350)} style={styles.card}>
              <Text style={styles.section}>Performance</Text>
              <View style={styles.rateRow}>
                <Text style={styles.rateBig}>{stats.winPct}%</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>Match win rate</Text>
                  <Bar value={stats.winPct / 100} color={colors.green} delay={150} />
                  <Text style={styles.hint}>
                    {stats.wins} won · {stats.losses} lost · {stats.matches} finished
                  </Text>
                </View>
              </View>
              <View style={styles.rateRow}>
                <Text style={[styles.rateBig, { fontSize: 28 }]}>{stats.roundWinPct}%</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>Round win rate</Text>
                  <Bar value={stats.roundWinPct / 100} color={colors.blue} delay={250} />
                  <Text style={styles.hint}>
                    {stats.roundWins} of {stats.rounds} rounds
                  </Text>
                </View>
              </View>
              <View style={styles.rateRow}>
                <Text style={[styles.rateBig, { fontSize: 28 }]}>{stats.bidPct}%</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>Bids made</Text>
                  <Bar value={stats.bidPct / 100} color={colors.gold} delay={350} />
                  <Text style={styles.hint}>
                    {stats.bidsMade} of {stats.bidsPlaced} bids met
                  </Text>
                </View>
              </View>
              <Text style={styles.label}>Recent form</Text>
              {stats.recent.length === 0 ? (
                <Text style={styles.hint}>Finish a match to see your form.</Text>
              ) : (
                <View style={styles.form}>
                  {stats.recent.map((r, i) => (
                    <View key={i} style={[styles.dot, { backgroundColor: r === 'W' ? colors.green : colors.red }]}>
                      <Text style={styles.dotText}>{r}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(140).duration(350)} style={styles.grid}>
              <Tile label="Matches" value={stats.matches} />
              <Tile label="Current streak" value={stats.currentStreak} sub={`best ${stats.bestStreak}`} />
              <Tile label="Courts" value={stats.courts} sub={`against ${stats.courtsAgainst}`} />
              <Tile label="7 in a row" value={stats.sevenStraights} />
              <Tile label="Points for" value={stats.pointsFor} sub={`against ${stats.pointsAgainst}`} />
              <Tile label="Flawless wins" value={stats.perfectWins} />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(200).duration(350)} style={styles.card}>
              <Text style={styles.section}>
                Trophies {unlocked}/{trophies.length}
              </Text>
              <View style={styles.grid}>
                {trophies.map((t) => (
                  <View key={t.id} style={[styles.trophy, !t.unlocked && { opacity: 0.55 }]}>
                    <Text style={[styles.trophyIcon, !t.unlocked && { opacity: 0.35 }]}>
                      {t.unlocked ? t.icon : '🔒'}
                    </Text>
                    <Text style={styles.trophyTitle} numberOfLines={1}>
                      {t.title}
                    </Text>
                    <Text style={styles.trophyDesc} numberOfLines={2}>
                      {t.desc}
                    </Text>
                    {!t.unlocked && <Bar value={t.progress} color={colors.gold} />}
                    {t.unlocked && <Text style={[styles.hint, { color: colors.green }]}>Unlocked</Text>}
                  </View>
                ))}
              </View>
            </Animated.View>
          </>
        )}
        <Button title="Log out" kind="ghost" onPress={() => void signOut()} />
      </ScrollView>
    </Screen>
  );
}
/** One label/value row in the account details block. */
function Detail({ label, value }) {
  const { s: styles } = useStyles(makeStyles);
  return (
    <View style={styles.detail}>
      <Text style={styles.hint}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
// Screen styles from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
    back: { color: colors.gold, fontSize: 17 },
    title: { color: colors.text, fontSize: 18, fontWeight: '800' },
    card: {
      backgroundColor: colors.panel,
      borderRadius: 18,
      padding: 16,
      gap: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: '#fff', fontSize: 28, fontWeight: '900' },
    name: { color: colors.text, fontSize: 22, fontWeight: '900' },
    badges: { flexDirection: 'row', gap: 8, marginTop: 4, alignItems: 'center' },
    rank: { color: colors.gold, fontWeight: '800', fontSize: 13 },
    badge: {
      color: colors.muted,
      fontSize: 11,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 7,
      paddingVertical: 1,
    },
    details: { gap: 8 },
    detail: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    detailValue: { color: colors.text, fontWeight: '600', flexShrink: 1 },
    section: { color: colors.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
    label: { color: colors.text, fontWeight: '700', fontSize: 14 },
    hint: { color: colors.muted, fontSize: 12 },
    rateRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    rateBig: { color: colors.text, fontSize: 40, fontWeight: '900', minWidth: 86 },
    barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.panelAlt, overflow: 'hidden' },
    barFill: { height: 8, borderRadius: 4 },
    form: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    dotText: { color: '#fff', fontWeight: '800', fontSize: 12 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      flexGrow: 1,
      flexBasis: '30%',
      backgroundColor: colors.panel,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    tileValue: { color: colors.text, fontSize: 24, fontWeight: '900' },
    tileLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },
    tileSub: { color: colors.muted, fontSize: 10 },
    trophy: {
      flexGrow: 1,
      flexBasis: '45%',
      backgroundColor: colors.panelAlt,
      borderRadius: 14,
      padding: 12,
      gap: 4,
      alignItems: 'center',
    },
    trophyIcon: { fontSize: 32 },
    trophyTitle: { color: colors.text, fontWeight: '800', fontSize: 14 },
    trophyDesc: { color: colors.muted, fontSize: 11, textAlign: 'center', minHeight: 28 },
  });
