// Table widgets: trump badge, per-player seat chips, and the cards played in the middle of the table.
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SUIT_SYMBOL } from '../engine/cards';
import { CardBack, CardFace, cardHeight } from './Card';
import { suitColor, useStyles } from './theme';
/** Unit vector from table centre towards a seat (0 bottom, 1 right, 2 top, 3 left). */
// (below)
export const SEAT_DIR = {
  0: { x: 0, y: 1 },
  1: { x: 1, y: 0 },
  2: { x: 0, y: -1 },
  3: { x: -1, y: 0 },
};
/** Small badge showing the trump suit (or "?" while it is hidden). Pops when it changes. */
export function TrumpBadge({ suit, hidden }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  // Scale value used for the pop animation.
  const pop = useSharedValue(1);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.35, { duration: 160 }), withSpring(1));
  }, [suit, hidden]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={[styles.badge, st]}>
      <Text style={styles.badgeLabel}>TRUMP</Text>
      <Text style={[styles.badgeSuit, { color: suit && !hidden ? suitColor(suit, colors) : colors.muted }]}>
        {suit && !hidden ? SUIT_SYMBOL[suit] : '?'}
      </Text>
    </Animated.View>
  );
}
/**
 * Player nameplate with avatar, bid/trick counts, dealer and caller markers, and a fan of face-down
 * cards. A pulsing gold ring marks the player whose turn it is.
 * Props: name, initial, team, active, winner, bid, tricks, cards, isDealer, isCaller.
 */
export function SeatChip(p) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const reduce = useReducedMotion();
  // 0..1 pulse driving the active-turn ring.
  const glow = useSharedValue(0);
  useEffect(() => {
    if (p.active && !reduce)
      glow.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    else glow.value = withTiming(0, { duration: 200 });
  }, [p.active]);
  const ring = useAnimatedStyle(() => ({
    borderColor: p.active ? colors.gold : 'transparent',
    shadowOpacity: 0.2 + glow.value * 0.7,
    transform: [{ scale: 1 + glow.value * 0.05 }],
  }));
  // Team colour: blue for the player's team (0), red for opponents.
  const tcolor = p.team === 0 ? colors.blue : colors.red;
  const cw = 16;
  // Draw at most 7 card backs; the real count is printed on top.
  const shown = Math.min(p.cards, 7);
  return (
    <View style={styles.seatWrap}>
      <Animated.View style={[styles.seat, { shadowColor: colors.gold }, ring]}>
        <View style={[styles.avatar, { backgroundColor: tcolor }]}>
          <Text style={styles.avatarText}>{(p.initial ?? p.name).slice(0, 1).toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.seatName} numberOfLines={1}>
            {p.name}
            {p.winner ? ' 👑' : ''}
          </Text>
          <Text style={styles.seatSub}>
            {p.bid != null ? `Bid ${p.bid} · ` : ''}
            {p.tricks} tricks{p.isDealer ? ' · D' : ''}
            {p.isCaller ? ' · Rang' : ''}
          </Text>
        </View>
      </Animated.View>
      {p.cards > 0 && (
        <View style={{ height: cardHeight(cw) + 4, width: cw + shown * 7, marginTop: 4 }}>
          {Array.from({ length: shown }).map((_, i) => (
            <View key={i} style={{ position: 'absolute', left: i * 7, top: 0 }}>
              <CardBack width={cw} />
            </View>
          ))}
          <View style={styles.count}>
            <Text style={styles.countText}>{p.cards}</Text>
          </View>
        </View>
      )}
    </View>
  );
}
// Deterministic pseudo-random tilt (-8..8 deg) derived from the card id, so every played card rests at
// a slightly different angle but the same card always looks the same.
function tilt(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 97;
  return (h % 17) - 8;
}
/** The cards currently on the table, one per played seat. Ignores touches so taps reach the hand. */
export function TrickArea({ plays, cardWidth, sweepTo, winnerSeat }) {
  const { s: styles } = useStyles(makeStyles);
  // Distance of each played card from the centre.
  const gap = cardWidth * 0.62;
  return (
    <View style={styles.trick} pointerEvents="none">
      {plays.map((pl) => (
        <PlayedCard key={pl.card.id} play={pl} width={cardWidth} gap={gap} sweepTo={sweepTo} winnerSeat={winnerSeat} />
      ))}
    </View>
  );
}
/** One card in the trick: flies in from its seat, highlights if it wins, then is swept to the winner. */
function PlayedCard({ play, width, gap, sweepTo, winnerSeat }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const isWinner = winnerSeat === play.seat;
  const hl = useSharedValue(0);
  const reduce = useReducedMotion();
  // Direction from table centre to this player's seat.
  const d = SEAT_DIR[play.seat];
  const h = cardHeight(width);
  // Resting position (bx, by) vs the off-screen start position (startX, startY) the card flies in from.
  const bx = d.x * gap * 1.15;
  const by = d.y * gap * 1.15;
  const startX = d.x * 260;
  const startY = d.y * 360;
  // Animated values; with reduced motion the card simply appears in place.
  const tx = useSharedValue(reduce ? bx : startX);
  const ty = useSharedValue(reduce ? by : startY);
  const rot = useSharedValue(reduce ? tilt(play.card.id) : tilt(play.card.id) * 4);
  const sc = useSharedValue(reduce ? 1 : 0.7);
  const op = useSharedValue(1);
  useEffect(() => {
    const cfg = { damping: 15, stiffness: 150, mass: 0.8 };
    tx.value = withSpring(bx, cfg);
    ty.value = withSpring(by, cfg);
    rot.value = withSpring(tilt(play.card.id), cfg);
    sc.value = withSpring(1, cfg);
  }, []);
  // The winning card steps forward, grows and glows; the losers dim and shrink back.
  useEffect(() => {
    if (winnerSeat === null) return;
    if (isWinner) {
      tx.value = withSpring(0, { damping: 14, stiffness: 160 });
      ty.value = withSpring(0, { damping: 14, stiffness: 160 });
      rot.value = withSpring(0, { damping: 14, stiffness: 160 });
      sc.value = withSpring(1.55, { damping: 10, stiffness: 170 });
      hl.value = withTiming(1, { duration: 250 });
    } else {
      sc.value = withTiming(0.82, { duration: 250 });
      op.value = withTiming(0.4, { duration: 250 });
    }
  }, [winnerSeat]);
  // Sweep to the winner. The winning card keeps growing on its way, the others shrink away.
  useEffect(() => {
    if (sweepTo === null) return;
    const s = SEAT_DIR[sweepTo];
    const ease = Easing.in(Easing.cubic);
    tx.value = withTiming(s.x * 300, { duration: 450, easing: ease });
    ty.value = withTiming(s.y * 400, { duration: 450, easing: ease });
    if (isWinner) {
      sc.value = withTiming(2.1, { duration: 450, easing: ease });
      op.value = withDelay(280, withTiming(0, { duration: 170 }));
    } else {
      sc.value = withTiming(0.45, { duration: 450 });
      op.value = withTiming(0, { duration: 450 });
    }
  }, [sweepTo]);
  const st = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${rot.value}deg` }, { scale: sc.value }],
  }));
  // Opacity of the gold highlight ring drawn around the winning card.
  const glow = useAnimatedStyle(() => ({ opacity: hl.value }));
  return (
    <Animated.View style={[{ position: 'absolute', left: -width / 2, top: -h / 2, zIndex: isWinner ? 10 : 1 }, st]}>
      <CardFace id={play.card.id} width={width} />
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -3,
            top: -3,
            right: -3,
            bottom: -3,
            borderRadius: width * 0.09,
            borderWidth: 3,
            borderColor: colors.gold,
            shadowColor: colors.gold,
            shadowOpacity: 0.95,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
          },
          glow,
        ]}
      />
    </Animated.View>
  );
}
// Styles for the badge, seat chips and trick area, built from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    badge: {
      alignItems: 'center',
      backgroundColor: colors.panel,
      borderColor: colors.gold,
      borderWidth: 1.5,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 3,
      minWidth: 54,
    },
    badgeLabel: { color: colors.gold, fontSize: 9, fontWeight: '700', letterSpacing: 1.5 },
    badgeSuit: { fontSize: 24, lineHeight: 28 },
    seatWrap: { alignItems: 'center' },
    seat: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.seatBg,
      borderRadius: 24,
      paddingVertical: 5,
      paddingLeft: 5,
      paddingRight: 12,
      borderWidth: 2,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 0 },
      elevation: 3,
    },
    avatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: '#fff', fontWeight: '800' },
    seatName: { color: colors.text, fontWeight: '700', fontSize: 13, maxWidth: 86 },
    seatSub: { color: colors.muted, fontSize: 10 },
    count: {
      position: 'absolute',
      right: -4,
      bottom: -4,
      backgroundColor: colors.gold,
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    countText: { fontSize: 10, fontWeight: '800', color: '#222' },
    trick: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  });
