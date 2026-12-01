// Game screen: renders the table, seats, the player's hand and the overlays for the current stage.
// All game logic lives in store/gameStore.js; this file only reads that state and forwards taps.
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { setSoundEnabled, soundEnabled } from '../../audio/sound';
import { Alert, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Screen, useScreenInsets } from '../../ui/Screen';
import { playerNames } from '../../firebase/history';
import { legalFor } from '../../engine/round';
import { useAuth } from '../../store/authStore';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settingsStore';
import { DealFx, ShuffleFx } from '../../ui/Effects';
import { Hand } from '../../ui/Hand';
import { botBid } from '../../ai/bot';
import { loadHistory, serializeMatch } from '../../firebase/history';
import { computeStats, newTrophies } from '../../stats/stats';
import { BidPicker, MatchSummary, RoundSummary, TrumpPicker } from '../../ui/Overlays';
import { SeatChip, TrickArea, TrumpBadge } from '../../ui/Table';
import { useStyles } from '../../ui/theme';
/** The match screen. Seat 0 (bottom) is the human; seats 1 and 3 are opponents, seat 2 is the partner. */
export default function Game() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const { width: winW, height: winH } = useWindowDimensions();
  const pad = useScreenInsets();
  // Usable width after removing safe-area insets.
  const width = winW - pad.left - pad.right;
  const user = useAuth((s) => s.user);
  // Whole game store: `g` gives state (match, round, stage...) and actions (playHuman, bid...).
  const g = useGame();
  const { match, round, stage } = g;
  // Local mirror of the sound setting so the speaker icon re-renders when toggled.
  const [soundOn, setSoundOn] = useState(soundEnabled());
  // Fixed seat names; the human uses their account name.
  const players = useMemo(() => playerNames(user?.name ?? 'Guest'), [user?.name]);
  // When a match ends, work out which trophies it unlocked (stats before vs after).
  const [unlockedNow, setUnlockedNow] = useState([]);
  useEffect(() => {
    if (!user || stage !== 'matchDone' || !match || !g.meta) {
      setUnlockedNow([]);
      return;
    }
    // `live` avoids setting state if the screen unmounts or the stage changes before the load finishes.
    let live = true;
    loadHistory(user)
      .then((h) => {
        // Compare stats without this match vs with it; any trophy only in the second set is new.
        const before = h.filter((m) => m.id !== g.meta.id);
        const current = serializeMatch(g.meta.id, user, g.meta.startedAt, match);
        if (live) setUnlockedNow(newTrophies(computeStats(before), computeStats([...before, current])));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [stage]);
  useEffect(() => {
    // Match ended or was quit: go back to the home screen.
    if (!match) router.replace('/');
  }, [match]);
  useEffect(() => {
    // Haptic success tap when the human wins a trick.
    if (g.trickWinnerSeat === 0)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, [g.trickWinnerSeat]);
  // Nothing to draw until a match exists (the effect above is redirecting home).
  if (!match || !user) return null;
  // It is the human's turn to play a card.
  const myTurn = stage === 'playing' && round?.phase === 'PLAYING' && round.turn === 0;
  // Set of card ids the human may play now; null disables the hand (not their turn).
  const legalIds = myTurn && round ? new Set(legalFor(round, 0).map((c) => c.id)) : null;
  // Card size scales with screen width and height, clamped to a readable 44-76px.
  const cardW = Math.max(44, Math.min(76, (width - 24) / 6.3, (winH - pad.top - pad.bottom) * 0.105));
  // Width of cards shown in the middle of the table.
  const trickW = Math.min(66, width * 0.17);
  const handCards = round?.hands[0] ?? [];
  // Tricks won so far per team: [your team, opponents].
  const tricks = round?.tricksWon ?? [0, 0];
  // Seat whose turn it is (highlighted), or null outside play.
  const active = stage === 'playing' && round?.phase === 'PLAYING' ? round.turn : null;
  // With hidden rang, the opponents' trump suit stays "?" until it is revealed.
  const hiddenTrump = match.config.hiddenRang && !!round && !round.trumpRevealed && round.trumpCaller % 2 === 1;
  // Props shared by every <SeatChip> for seat `s`.
  const seatProps = (s) => ({
    name: players[s].name,
    cards: round?.hands[s].length ?? 0,
    active: active === s,
    tricks: tricks[s % 2],
    team: s % 2,
    isDealer: round?.dealer === s,
    isCaller: round?.trumpCaller === s && !!round.trump,
    winner: g.trickWinnerSeat === s,
    bid: round?.bids[s] ?? null,
  });
  // True while the human must place a bid.
  const myBidTurn = stage === 'bidding' && round?.phase === 'BIDDING' && round.turn === 0;
  // Combined team bids, shown once all four players have bid.
  const teamBids =
    round && round.bids.every((b) => b !== null)
      ? [(round.bids[0] ?? 0) + (round.bids[2] ?? 0), (round.bids[1] ?? 0) + (round.bids[3] ?? 0)]
      : null;
  // Status line under the table; the nested ternary picks one message by stage.
  const status =
    stage === 'shuffling'
      ? 'Shuffling…'
      : stage === 'dealing1' || stage === 'dealing2'
        ? 'Dealing…'
        : stage === 'trump' || myBidTurn
          ? ''
          : stage === 'bidding'
            ? `${players[round?.turn ?? 1].name} is bidding…`
            : stage === 'trickDone'
              ? `${players[g.trickWinnerSeat ?? 0].name} wins the trick`
              : myTurn
                ? 'Your turn'
                : active !== null
                  ? `${players[active].name} is thinking…`
                  : '';
  // Confirm before abandoning a match.
  const quit = () =>
    Alert.alert('Leave match?', 'Rounds already finished stay in your history.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          g.quit();
          router.replace('/');
        },
      },
    ]);
  return (
    <Screen style={styles.safe}>
      <View style={styles.top}>
        <Pressable onPress={quit} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>✕</Text>
        </Pressable>
        <View style={styles.scoreBoard}>
          <Score label="You" value={match.scores[0]} color={colors.blue} />
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.target}>to {match.config.matchTarget}</Text>
            <Text style={styles.tricks}>
              Tricks {tricks[0]}–{tricks[1]}
            </Text>
            {teamBids && (
              <Text style={styles.tricks}>
                Bids {teamBids[0]}–{teamBids[1]}
              </Text>
            )}
          </View>
          <Score label="Them" value={match.scores[1]} color={colors.red} />
        </View>
        <Pressable
          onPress={() => {
            setSoundEnabled(!soundOn);
            setSoundOn(!soundOn);
          }}
          hitSlop={10}
          style={styles.back}
          accessibilityLabel={soundOn ? 'Mute sounds' : 'Unmute sounds'}
        >
          <Text style={styles.backText}>{soundOn ? '🔊' : '🔇'}</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/how-to-play')}
          hitSlop={10}
          style={styles.back}
          accessibilityLabel="How to play"
        >
          <Text style={[styles.backText, { fontWeight: '800' }]}>?</Text>
        </Pressable>
        <TrumpBadge suit={round?.trump ?? null} hidden={hiddenTrump} />
      </View>

      <View style={styles.table}>
        <View style={styles.felt} />
        <View style={[styles.seatPos, { top: 6, alignSelf: 'center' }]}>
          <SeatChip {...seatProps(2)} />
        </View>
        <View style={[styles.seatPos, { left: 4, top: '36%' }]}>
          <SeatChip {...seatProps(3)} />
        </View>
        <View style={[styles.seatPos, { right: 4, top: '36%' }]}>
          <SeatChip {...seatProps(1)} />
        </View>

        {stage === 'shuffling' && <ShuffleFx key="shuffle" />}
        {stage === 'dealing1' && <DealFx key="d1" perSeat={5} />}
        {stage === 'dealing2' && <DealFx key="d2" perSeat={8} />}
        {round && (
          <TrickArea plays={round.currentTrick} cardWidth={trickW} sweepTo={g.sweepTo} winnerSeat={g.trickWinnerSeat} />
        )}

        {stage === 'trickDone' && g.trickWinnerSeat !== null && g.sweepTo === null && (
          <Animated.View
            key={`w${g.trickNo}`}
            entering={ZoomIn.springify().damping(11)}
            exiting={FadeOut.duration(150)}
            style={[styles.winnerPill, { borderColor: g.trickWinnerSeat % 2 === 0 ? colors.blue : colors.red }]}
            pointerEvents="none"
          >
            <Text style={styles.winnerText}>
              👑 {g.trickWinnerSeat === 0 ? 'You win' : `${players[g.trickWinnerSeat].name} wins`} the trick
            </Text>
          </Animated.View>
        )}
        {!!status && stage !== 'trickDone' && (
          <Animated.Text key={status} entering={FadeIn} exiting={FadeOut} style={styles.status}>
            {status}
          </Animated.Text>
        )}
      </View>

      <View style={{ alignItems: 'center', marginBottom: -6 }}>
        <SeatChip {...seatProps(0)} cards={0} />
      </View>
      <Hand cards={handCards} width={width} cardWidth={cardW} legalIds={legalIds} onPlay={g.playHuman} />

      {stage === 'trump' && <TrumpPicker onPick={g.pickTrump} />}
      {myBidTurn && round && (
        <BidPicker
          trump={round.trumpRevealed || round.trumpCaller % 2 === 0 ? round.trump : null}
          suggested={botBid(round.hands[0], round.trumpRevealed || round.trumpCaller % 2 === 0 ? round.trump : null)}
          bids={round.bids}
          names={players.map((p) => p.name)}
          onBid={g.bid}
        />
      )}
      {stage === 'roundDone' && <RoundSummary match={match} onNext={g.nextRound} />}
      {stage === 'matchDone' && (
        <MatchSummary
          match={match}
          trophies={unlockedNow}
          onAgain={() => g.newMatch(useSettings.getState().config, user)}
          onExit={() => {
            g.quit();
            router.replace('/');
          }}
        />
      )}
    </Screen>
  );
}
/** Scoreboard number that fades in when it changes. */
function Score({ label, value, color }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  return (
    <View style={{ alignItems: 'center', minWidth: 40 }}>
      <Animated.Text key={value} entering={FadeIn.duration(350)} style={[styles.scoreNum, { color }]}>
        {value}
      </Animated.Text>
      <Text style={styles.scoreLabel}>{label}</Text>
    </View>
  );
}
// Screen styles from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, gap: 8 },
    back: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.panelAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backText: { color: colors.text, fontSize: 16 },
    scoreBoard: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
    scoreNum: { fontSize: 28, fontWeight: '900', lineHeight: 32 },
    scoreLabel: { color: colors.muted, fontSize: 11 },
    target: { color: colors.gold, fontSize: 11, fontWeight: '700' },
    tricks: { color: colors.muted, fontSize: 11 },
    table: { flex: 1, marginHorizontal: 6 },
    felt: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.felt,
      borderRadius: 28,
      borderWidth: 3,
      borderColor: colors.feltDark,
    },
    seatPos: { position: 'absolute' },
    winnerPill: {
      position: 'absolute',
      top: '14%',
      alignSelf: 'center',
      backgroundColor: colors.panel,
      borderWidth: 2,
      borderRadius: 20,
      paddingHorizontal: 18,
      paddingVertical: 8,
    },
    winnerText: { color: colors.gold, fontWeight: '900', fontSize: 17 },
    status: {
      position: 'absolute',
      bottom: 10,
      alignSelf: 'center',
      color: '#fff',
      fontWeight: '700',
      backgroundColor: 'rgba(0,0,0,0.35)',
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: 12,
      overflow: 'hidden',
    },
  });
