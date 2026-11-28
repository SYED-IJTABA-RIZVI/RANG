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
export function Hand({ cards, width, cardWidth, legalIds, onPlay }) {
  const sorted = useMemo(() => sortHand(cards), [cards]);
  const [selected, setSelected] = useState(null);
  const n = sorted.length;
  const step = Math.min(cardWidth * 0.62, n > 1 ? (width - cardWidth - 8) / (n - 1) : 0);
  const total = (n - 1) * step + cardWidth;
  const left0 = (width - total) / 2;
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
  const seen = useRef(new Set());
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
function HandCard(p) {
  const reduce = useReducedMotion();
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
  const latest = useRef(p);
  latest.current = p;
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
          const tap = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
          dx.value = withSpring(0);
          dy.value = withSpring(0);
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
  const style = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [
      { translateX: tx.value + dx.value + shake.value },
      { translateY: ty.value + lift.value + dy.value + interpolate(appear.value, [0, 1], [-340, 0]) },
      { rotate: `${rot.value}deg` },
      { scale: interpolate(appear.value, [0, 1], [0.55, 1]) },
    ],
  }));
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
