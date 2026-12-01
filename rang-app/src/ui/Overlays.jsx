// Reusable UI pieces: Button plus the full-screen overlays shown during a game
// (trump picker, bid picker, round summary and match summary).
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, ZoomIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { play } from '../audio/sound';
import { SUIT_NAME, SUIT_SYMBOL, SUITS } from '../engine/cards';
import { Confetti } from './Effects';
import { suitColor, useStyles } from './theme';
/** Themed button. kind: 'primary' (gold) | 'ghost' (outlined) | 'danger'. Gives haptic feedback on press. */
export function Button({ title, onPress, kind = 'primary', disabled }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        kind === 'ghost' && styles.btnGhost,
        kind === 'danger' && { backgroundColor: colors.danger },
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.btnText, kind === 'ghost' && { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}
/** Overlay where the trump caller chooses the rang suit; `onPick` receives the suit letter. */
export function TrumpPicker({ onPick }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.pickerWrap}>
      <Animated.View entering={SlideInDown.springify().damping(16)} style={styles.picker}>
        <Text style={styles.title}>Choose Rang</Text>
        <Text style={styles.sub}>Pick the trump suit from your first five cards.</Text>
        <View style={styles.suits}>
          {SUITS.map((s, i) => (
            <Animated.View key={s} entering={ZoomIn.delay(120 + i * 70).springify()}>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
                  onPick(s);
                }}
                style={({ pressed }) => [styles.suitBtn, pressed && { transform: [{ scale: 0.92 }] }]}
                accessibilityLabel={SUIT_NAME[s]}
              >
                <Text style={[styles.suitGlyph, { color: suitColor(s, colors) }]}>{SUIT_SYMBOL[s]}</Text>
                <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    </Animated.View>
  );
}
/** Big centred bid selector shown after the first five cards (and trump) are known. */
export function BidPicker({ trump, suggested, bids, names, onBid }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  // Current bid, starting from the AI-style suggestion for this hand.
  const [n, setN] = React.useState(suggested);
  // Step the bid by +/-1, clamped to the valid 0..13 range.
  const tap = (d) => {
    Haptics.selectionAsync().catch(() => undefined);
    play('select');
    setN((v) => Math.max(0, Math.min(13, v + d)));
  };
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.pickerWrap}>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.picker, styles.bidPanel]}>
        <Text style={styles.title}>Your bid</Text>
        <Text style={styles.sub}>
          How many tricks will you win?{trump ? '  Rang: ' : ''}
          {trump && <Text style={{ color: suitColor(trump, colors), fontWeight: '800' }}>{SUIT_SYMBOL[trump]}</Text>}
        </Text>
        <View style={styles.bidRow}>
          <Pressable style={styles.bidStep} onPress={() => tap(-1)} hitSlop={10} accessibilityLabel="Lower bid">
            <Text style={styles.bidStepText}>−</Text>
          </Pressable>
          <View style={styles.bidNumWrap}>
            <Animated.Text key={n} entering={ZoomIn.duration(160)} style={styles.bidNum}>
              {n}
            </Animated.Text>
            <Text style={styles.bidCaption}>{n === 0 ? 'no bid' : n === 1 ? 'trick' : 'tricks'}</Text>
          </View>
          <Pressable style={styles.bidStep} onPress={() => tap(1)} hitSlop={10} accessibilityLabel="Raise bid">
            <Text style={styles.bidStepText}>+</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>Suggested for your hand: {suggested}</Text>
        {bids.some((b) => b !== null) && (
          <View style={styles.bidChips}>
            {bids.map((b, i) =>
              b === null || i === 0 ? null : (
                <View key={i} style={[styles.chip, { borderColor: i % 2 === 0 ? colors.blue : colors.red }]}>
                  <Text style={styles.chipText}>
                    {names[i]} {b}
                  </Text>
                </View>
              ),
            )}
          </View>
        )}
        <Text style={styles.hint}>Partners' bids are added. Meet your team total for a bonus point.</Text>
        <Button title={n === 0 ? 'No bid' : `Bid ${n}`} onPress={() => onBid(n)} />
      </Animated.View>
    </Animated.View>
  );
}
// Team labels for summaries (team 0 = the player's side).
const TEAM = ['You & Kabir', 'Zara & Mira'];
/** Result overlay after each round: winner, points, bid outcome and the running score. */
export function RoundSummary({ match, onNext }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  // The round that just finished is the last entry in the match history.
  const rec = match.rounds[match.rounds.length - 1];
  const r = rec.result;
  const mine = r.winnerTeam === 0;
  // Headline depends on the special results first (Court / seven in a row), then win or loss.
  const title = r.court ? 'COURT!' : r.earlyWin ? 'Seven in a row!' : mine ? 'Round won' : 'Round lost';
  return (
    <Animated.View entering={FadeIn} style={styles.modalWrap}>
      {(r.court || r.earlyWin) && mine && <Confetti />}
      <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.card}>
        <Text style={[styles.title, { color: mine ? colors.gold : colors.red }]}>{title}</Text>
        <Text style={styles.sub}>
          {TEAM[r.winnerTeam]} took {r.tricksWon[r.winnerTeam]} tricks · +{r.points}
        </Text>
        {r.bids && (
          <View style={{ gap: 2 }}>
            {[0, 1].map((t) => (
              <Text key={t} style={[styles.sub, { color: r.bidMade[t] ? colors.green : colors.muted }]}>
                {t === 0 ? 'You' : 'Them'}: bid {r.bids[t]}, took {r.tricksWon[t]}
                {r.bidMade[t] ? `  ✓ +${r.bidBonus[t]}` : r.bids[t] > 0 ? '  ✗' : ''}
              </Text>
            ))}
          </View>
        )}
        <View style={styles.scoreRow}>
          <ScoreCol label="You" value={match.scores[0]} color={colors.blue} />
          <Text style={styles.dash}>–</Text>
          <ScoreCol label="Them" value={match.scores[1]} color={colors.red} />
        </View>
        <Text style={styles.target}>First to {match.config.matchTarget}</Text>
        <Button title="Next round" onPress={onNext} />
      </Animated.View>
    </Animated.View>
  );
}
/** End-of-match overlay: final score, any newly unlocked trophies, play again / exit. */
export function MatchSummary({ match, trophies = [], onAgain, onExit }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const won = match.winnerTeam === 0;
  return (
    <Animated.View entering={FadeIn} style={styles.modalWrap}>
      {won && <Confetti count={70} />}
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>
        <Text style={[styles.title, { color: won ? colors.gold : colors.red }]}>
          {won ? 'You win the match!' : 'Match lost'}
        </Text>
        <View style={styles.scoreRow}>
          <ScoreCol label="You" value={match.scores[0]} color={colors.blue} />
          <Text style={styles.dash}>–</Text>
          <ScoreCol label="Them" value={match.scores[1]} color={colors.red} />
        </View>
        <Text style={styles.sub}>{match.rounds.length} rounds played · saved to history</Text>
        {trophies.map((t, i) => (
          <Animated.View
            key={t.id}
            entering={ZoomIn.delay(500 + i * 250)
              .springify()
              .damping(10)}
            style={styles.trophyBanner}
          >
            <Text style={{ fontSize: 26 }}>{t.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.trophyHead}>Trophy unlocked</Text>
              <Text style={styles.trophyName}>{t.title}</Text>
            </View>
          </Animated.View>
        ))}
        <View style={{ gap: 10, alignSelf: 'stretch' }}>
          <Button title="Play again" onPress={onAgain} />
          <Button title="Home" kind="ghost" onPress={onExit} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}
/** A big score number with its label underneath. */
function ScoreCol({ label, value, color }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={[styles.big, { color }]}>{value}</Text>
      <Text style={styles.sub}>{label}</Text>
    </View>
  );
}
// Styles for the buttons and overlays, built from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    btn: {
      backgroundColor: colors.gold,
      paddingVertical: 13,
      paddingHorizontal: 26,
      borderRadius: 14,
      alignItems: 'center',
    },
    btnGhost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.muted },
    btnText: { color: colors.onGold, fontWeight: '800', fontSize: 16 },
    pickerWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      justifyContent: 'center',
      alignItems: 'center',
    },
    picker: {
      backgroundColor: colors.panel,
      borderRadius: 22,
      padding: 18,
      alignItems: 'center',
      borderColor: colors.gold,
      borderWidth: 1.5,
      marginHorizontal: 16,
    },
    title: { color: colors.text, fontSize: 24, fontWeight: '800', marginBottom: 4 },
    sub: { color: colors.muted, fontSize: 13, textAlign: 'center' },
    suits: { flexDirection: 'row', gap: 10, marginTop: 14 },
    suitBtn: {
      width: 74,
      paddingVertical: 10,
      borderRadius: 16,
      alignItems: 'center',
      backgroundColor: colors.panelAlt,
      borderWidth: 1,
      borderColor: colors.border,
    },
    suitGlyph: { fontSize: 34, lineHeight: 40 },
    suitName: { color: colors.muted, fontSize: 11 },
    modalWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      backgroundColor: colors.scrim,
      justifyContent: 'center',
      alignItems: 'center',
    },
    card: {
      width: '84%',
      maxWidth: 380,
      backgroundColor: colors.panel,
      borderRadius: 24,
      padding: 22,
      alignItems: 'center',
      gap: 10,
      borderWidth: 1.5,
      borderColor: colors.goldDark,
    },
    trophyBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      alignSelf: 'stretch',
      backgroundColor: colors.panelAlt,
      borderColor: colors.gold,
      borderWidth: 1.5,
      borderRadius: 14,
      padding: 10,
    },
    trophyHead: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
    trophyName: { color: colors.text, fontSize: 15, fontWeight: '800' },
    bidPanel: { paddingVertical: 22, paddingHorizontal: 26, gap: 10, minWidth: 300, maxWidth: 380 },
    bidRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, marginVertical: 4 },
    bidStep: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.panelAlt,
      borderWidth: 1.5,
      borderColor: colors.gold,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bidStepText: { color: colors.gold, fontSize: 32, fontWeight: '700', lineHeight: 36 },
    bidNumWrap: { alignItems: 'center', minWidth: 120 },
    bidNum: { color: colors.gold, fontSize: 108, fontWeight: '900', lineHeight: 118 },
    bidCaption: { color: colors.muted, fontSize: 14, marginTop: -6 },
    hint: { color: colors.muted, fontSize: 12, textAlign: 'center' },
    bidChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
    chip: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
    chipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
    scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 22, marginVertical: 6 },
    big: { fontSize: 46, fontWeight: '900', lineHeight: 52 },
    dash: { color: colors.muted, fontSize: 30 },
    target: { color: colors.muted, fontSize: 12, marginBottom: 6 },
  });
