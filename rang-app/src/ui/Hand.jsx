// The player's fanned hand of cards. Layout maths lives in <Hand>; each card's animation and
// touch handling (tap to select, tap again or swipe up to play) lives in <HandCard>.
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { play } from '../audio/sound';
import { sortHand } from '../engine/cards';
import { CardFace, cardHeight } from './Card';
/**
 * Fan of cards at the bottom of the screen.
 * @param width      available width for the whole fan
 * @param cardWidth  width of one card
 * @param legalIds   Set of playable card ids, or null when it is not the player's turn
 * @param onPlay     called with the card id when the player plays a card
 */
export function Hand({ cards, width, cardWidth, legalIds, onPlay }) {
  // Display order: grouped by suit, high to low.
  const sorted = useMemo(() => sortHand(cards), [cards]);
  // Id of the card currently lifted (first tap selects, second tap plays).
  const [selected, setSelected] = useState(null);
  const n = sorted.length;
  // Horizontal distance between neighbouring cards: overlap them if the hand would not fit.
  const step = Math.min(cardWidth * 0.62, n > 1 ? (width - cardWidth - 8) / (n - 1) : 0);
  // Total fan width, used to centre it.
  const total = (n - 1) * step + cardWidth;
  const left0 = (width - total) / 2;
  // Index of the middle card: rotation and droop grow with distance from it.
  const mid = (n - 1) / 2;
  const h = cardHeight(cardWidth);
  // base offset (40) + fan droop at the outer cards + room for the lift, so nothing is clipped
  const droop = Math.pow(mid, 2) * (n > 8 ? 0.9 : 1.4);
  const boxH = h + 40 + droop + 8;
  useEffect(() => {
    if (selected && !sorted.some((c) => c.id === selected)) setSelected(null);
  }, [sorted, selected]);
  useEffect(() => {
    if (!legalIds) setSelected(null);
  }, [legalIds]);
  // Cards that were already in hand do not re-delay; new cards cascade in.
  // Track which cards have already been shown.
  const seen = useRef(new Set());
  // Cards not seen before are animated in (dealt) one after another.
  const fresh = sorted.filter((c) => !seen.current.has(c.id));
  useEffect(() => {
    sorted.forEach((c) => seen.current.add(c.id));
  });
  return (
    <View style={{ width, height: boxH }}>
      {sorted.map((c, i) => {
        const freshIndex = fresh.indexOf(c);
        return (
          <HandCard
            key={c.id}
            card={c}
            x={left0 + i * step}
            angle={(i - mid) * (n > 8 ? 2.4 : 3.2)}
            drop={Math.pow(i - mid, 2) * (n > 8 ? 0.9 : 1.4)}
            order={i}
            width={cardWidth}
            playable={legalIds ? legalIds.has(c.id) : null}
            selected={selected === c.id}
            delay={freshIndex >= 0 ? freshIndex * 70 : 0}
            animateIn={freshIndex >= 0}
            onSelect={() => setSelected(c.id)}
            onPlay={() => {
              setSelected(null);
              onPlay(c.id);
            }}
          />
        );
      })}
    </View>
  );
}
/**
 * One card in the fan. Position/rotation/lift are reanimated shared values so animations run
 * on the UI thread. `p` holds: card, x, angle, drop, order, width, playable, selected, delay, animateIn,
 * onSelect, onPlay. `playable` is true/false for legal/illegal, null when it is not our turn.
 */
function HandCard(p) {
  // Respect the OS "reduce motion" accessibility setting.
  const reduce = useReducedMotion();
  // Animated values: base position (tx/ty), fan rotation, selection lift, finger-drag offset (dx/dy),
  // illegal-move shake, and a 0..1 "appear" progress for the deal-in animation.
  const tx = useSharedValue(p.x);
  const rot = useSharedValue(p.angle);
  const ty = useSharedValue(p.drop + 40);
  const lift = useSharedValue(0);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const shake = useSharedValue(0);
  const appear = useSharedValue(p.animateIn && !reduce ? 0 : 1);
  useEffect(() => {
    if (p.animateIn && !reduce) {
      appear.value = withDelay(p.delay, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
    }
  }, []);
  useEffect(() => {
    tx.value = withSpring(p.x, { damping: 16, stiffness: 140 });
    rot.value = withSpring(p.angle, { damping: 16, stiffness: 140 });
    ty.value = withSpring(p.drop + 40, { damping: 16, stiffness: 140 });
  }, [p.x, p.angle, p.drop]);
  useEffect(() => {
    lift.value = withSpring(p.selected ? -26 : 0, { damping: 14, stiffness: 220 });
  }, [p.selected]);
  // The PanResponder is created once, so it reads the newest props through this ref
  // (otherwise it would keep using stale props from the first render).
  const latest = useRef(p);
  latest.current = p;
  // Feedback for tapping/dragging an illegal card: shake, vibrate and play an error sound.
  const doShake = () => {
    shake.value = withSequence(
      withTiming(-7, { duration: 50 }),
      withTiming(7, { duration: 80 }),
      withTiming(-5, { duration: 70 }),
      withTiming(0, { duration: 50 }),
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    play('error', 0.8);
  };
  // Touch handling: a small movement is a tap; an upward swipe of more than 70px plays the card.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (_, g) => {
          if (latest.current.playable === null) return;
          dx.value = g.dx;
          dy.value = g.dy;
        },
        onPanResponderRelease: (_, g) => {
          const c = latest.current;
          // Moved less than 8px in both directions = tap, not a drag.
          const tap = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
          dx.value = withSpring(0);
          dy.value = withSpring(0);
          // Not our turn: cards can be dragged around but never played.
          if (c.playable === null) return; // not my turn
          if (tap) {
            if (!c.playable) return doShake();
            if (c.selected) c.onPlay();
            else {
              Haptics.selectionAsync().catch(() => undefined);
              play('select');
              c.onSelect();
            }
          } else if (g.dy < -70) {
            if (c.playable) {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
              c.onPlay();
            } else doShake();
          }
        },
        onPanResponderTerminate: () => {
          dx.value = withSpring(0);
          dy.value = withSpring(0);
        },
      }),
    [],
  );
  // Combine all animated values into the card's transform (runs on the UI thread).
  const style = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [
      { translateX: tx.value + dx.value + shake.value },
      { translateY: ty.value + lift.value + dy.value + interpolate(appear.value, [0, 1], [-340, 0]) },
      { rotate: `${rot.value}deg` },
      { scale: interpolate(appear.value, [0, 1], [0.55, 1]) },
    ],
  }));
  // Illegal cards are dimmed so the player can see what can be played.
  const dim = p.playable === false;
  return (
    <Animated.View
      {...pan.panHandlers}
      style={[{ position: 'absolute', left: 0, top: 0, zIndex: p.selected ? 100 : p.order }, style]}
    >
      <View style={{ opacity: dim ? 0.45 : 1 }}>
        <CardFace id={p.card.id} width={p.width} />
      </View>
    </Animated.View>
  );
}
