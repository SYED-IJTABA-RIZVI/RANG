// Decorative animations: shuffle riffle, deal fly-out and confetti. All of them respect the OS
// reduced-motion setting and ignore touches (pointerEvents="none").
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { CardBack, cardHeight } from './Card';
import { SEAT_DIR } from './Table';
// Width (px) of the card backs used in the shuffle and deal animations.
const W = 46;
/** Riffle: a stack of card backs splits and interleaves in the middle of the table. */
export function ShuffleFx() {
  return (
    <View style={styles.center} pointerEvents="none">
      {Array.from({ length: 10 }).map((_, i) => (
        <RiffleCard key={i} i={i} />
      ))}
    </View>
  );
}
/** One card of the riffle. Even/odd cards split to opposite sides, then slide back stacked. */
function RiffleCard({ i }) {
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    // -1 = left half of the deck, +1 = right half.
    const side = i % 2 === 0 ? -1 : 1;
    // Helper: animate to `v` over `d` ms, staggered by card index.
    const t = (v, d) => withDelay(i * 60, withTiming(v, { duration: d, easing: Easing.inOut(Easing.quad) }));
    x.value = t(side * 38, 350);
    r.value = t(side * 10, 350);
    // After the split (700ms), interleave: bring every card back to the centre, slightly stacked.
    setTimeout(() => {
      x.value = withDelay(i * 40, withTiming(0, { duration: 350, easing: Easing.inOut(Easing.quad) }));
      r.value = withDelay(i * 40, withTiming(0, { duration: 350 }));
      y.value = withDelay(i * 40, withTiming(-i * 1.2, { duration: 350 }));
    }, 700);
  }, []);
  const st = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${r.value}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: -W / 2, top: -cardHeight(W) / 2 }, st]}>
      <CardBack width={W} />
    </Animated.View>
  );
}
/** Cards fly from the deck in the centre towards each seat. */
export function DealFx({ perSeat }) {
  // Seat 0..3 (bottom, right, top, left).
  const seats = [0, 1, 2, 3];
  return (
    <View style={styles.center} pointerEvents="none">
      {seats.map((s) =>
        Array.from({ length: perSeat }).map((_, i) => <FlyCard key={`${s}-${i}`} seat={s} delay={(i * 4 + s) * 38} />),
      )}
    </View>
  );
}
/** One card back flying from the centre toward a seat and vanishing when it arrives. */
function FlyCard({ seat, delay }) {
  const reduce = useReducedMotion();
  // Progress 0 -> 1.
  const p = useSharedValue(0);
  useEffect(() => {
    if (!reduce) p.value = withDelay(delay, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, []);
  // Unit direction toward the seat; translated by a fixed distance scaled by progress.
  const d = SEAT_DIR[seat];
  const st = useAnimatedStyle(() => ({
    // Hide the card once it reaches its destination.
    opacity: p.value >= 1 ? 0 : 1,
    transform: [
      { translateX: d.x * 230 * p.value },
      { translateY: d.y * 330 * p.value },
      { rotate: `${p.value * 90 * (d.x !== 0 ? 1 : 0)}deg` },
      { scale: 1 - p.value * 0.35 },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: -W / 2, top: -cardHeight(W) / 2 }, st]}>
      <CardBack width={W} />
    </Animated.View>
  );
}
// Confetti piece colours.
const COLORS = ['#f2c14e', '#e05a5a', '#5aa9e0', '#4cc38a', '#f4f1e8', '#c77dff'];
/** Celebration confetti for a match win. Pieces get random size, speed, spin and drift. */
export function Confetti({ count = 36 }) {
  const { width, height } = useWindowDimensions();
  // Generate the random pieces once (not on every render) so they do not jump around.
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        x: Math.random() * width,
        delay: Math.random() * 600,
        dur: 1800 + Math.random() * 1400,
        size: 6 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        spin: 360 + Math.random() * 720,
        drift: (Math.random() - 0.5) * 120,
      })),
    [count, width],
  );
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => (
        <Piece key={i} {...p} height={height} />
      ))}
    </View>
  );
}
/** A single falling confetti piece: falls the full screen height while spinning and drifting sideways. */
function Piece(p) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(p.delay, withTiming(1, { duration: p.dur, easing: Easing.in(Easing.quad) }));
  }, []);
  const st = useAnimatedStyle(() => ({
    opacity: 1 - t.value * 0.4,
    transform: [
      { translateX: p.drift * t.value },
      { translateY: t.value * (p.height + 40) },
      { rotate: `${p.spin * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: p.x,
          top: -30,
          width: p.size,
          height: p.size * 1.6,
          backgroundColor: p.color,
          borderRadius: 2,
        },
        st,
      ]}
    />
  );
}
const styles = StyleSheet.create({
  center: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
});
