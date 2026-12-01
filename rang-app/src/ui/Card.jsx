import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect, Path } from 'react-native-svg';
import { cardImages } from '../assets/cardImages';
import { CARD_RATIO } from './theme';
/** Card height for a given width (keeps the real playing-card aspect ratio). */
export function cardHeight(width) {
  return Math.round(width * CARD_RATIO);
}
/** Front of a card: the PNG for the card id, clipped to rounded corners. */
export function CardFace({ id, width }) {
  return (
    <View style={[styles.face, { width, height: cardHeight(width), borderRadius: width * 0.07 }]}>
      <Image source={cardImages[id]} style={{ width, height: cardHeight(width) }} contentFit="fill" />
    </View>
  );
}
// Counter giving each card back a unique SVG pattern id (duplicate ids would clash).
let patternId = 0;
/** Back of a card: a red diamond-pattern drawn with SVG. */
export function CardBack({ width }) {
  const h = cardHeight(width);
  // Generate the id once per component instance.
  const pid = React.useMemo(() => `bk${patternId++}`, []);
  const r = width * 0.07;
  return (
    <View style={[styles.face, { width, height: h, borderRadius: r, backgroundColor: '#fff', padding: width * 0.05 }]}>
      <Svg width={width * 0.9} height={h - width * 0.1}>
        <Defs>
          <Pattern id={pid} width={10} height={10} patternUnits="userSpaceOnUse">
            <Rect width={10} height={10} fill="#7a1f2b" />
            <Path d="M5 0 L10 5 L5 10 L0 5 Z" fill="none" stroke="#e8c27a" strokeWidth={0.8} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" rx={r * 0.7} fill={`url(#${pid})`} />
      </Svg>
    </View>
  );
}
const styles = StyleSheet.create({
  face: {
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.3)',
  },
});
