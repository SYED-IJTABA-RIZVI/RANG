// How-to-play screen: static rules guide rendered from the SECTIONS data below.
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { useStyles } from '../../ui/theme';
// Content of the guide: each section has an icon, a title and a list of paragraphs.
// Edit this array to change the text; the screen needs no other changes.
const SECTIONS = [
  {
    icon: '🎯',
    title: 'Goal',
    body: [
      'Rang (Court Piece) is played by 4 players in 2 teams. You and Kabir (opposite you) play against Zara and Mira.',
      'Each round has 13 tricks. The team that wins 7 or more tricks wins the round. The first team to reach the match target (7 points by default) wins the match.',
    ],
  },
  {
    icon: '🃏',
    title: 'Deal & Rang (trump)',
    body: [
      'Everyone is dealt 5 cards first. The player after the dealer, the trump caller, looks at them and chooses the Rang: the trump suit for the round.',
      'The remaining 8 cards are then dealt, so everyone holds 13. The trump caller leads the first trick.',
    ],
  },
  {
    icon: '🔢',
    title: 'Bidding',
    body: [
      'After the Rang is chosen, every player bids how many tricks they expect to win, based on their first 5 cards. 0 means no bid.',
      'You and your partner’s bids are added into a team bid. A team that wins at least its team bid scores a bonus point, even if it lost the round.',
      'You can turn bidding off in Settings > Gameplay options.',
    ],
  },
  {
    icon: '👆',
    title: 'Playing a trick',
    body: [
      'Play goes anticlockwise. Tap a card to lift it, then tap it again (or drag it up to the table) to play it.',
      'You must follow the suit that was led if you have it. If you do not, you may play any card, including a trump.',
      'Cards that you cannot legally play are dimmed and shake if you tap them.',
    ],
  },
  {
    icon: '👑',
    title: 'Winning a trick',
    body: [
      'The highest trump in the trick wins. If no trump was played, the highest card of the suit that was led wins.',
      'Card order, high to low: A K Q J 10 9 8 7 6 5 4 3 2. The winner of a trick leads the next one. The winning card grows and glows so you can see who took it.',
    ],
  },
  {
    icon: '⭐',
    title: 'Scoring',
    body: [
      'Normal win (7+ tricks): 1 point.',
      'Seven in a row (the first 7 tricks without losing one): 2 points.',
      'Court (all 13 tricks): 4 points.',
      'Met team bid: +1 point. All point values can be changed in Settings > Gameplay options.',
    ],
  },
  {
    icon: '🕶️',
    title: 'Hidden Rang (optional)',
    body: [
      'The trump stays secret from the other team until someone cannot follow suit. Turn it on in Settings > Gameplay options.',
    ],
  },
  {
    icon: '💡',
    title: 'Tips',
    body: [
      'Lead aces and kings of non-trump suits early.',
      'Save your low trumps to cut a suit you have run out of.',
      'If your partner is already winning the trick, play your lowest card.',
      'Bid on aces and trump cards; each good trump is worth about a trick.',
    ],
  },
];
/** Scrollable list of rule cards that fade in one after another. */
export default function HowToPlay() {
  const { s: styles } = useStyles(makeStyles);
  return (
    <Screen style={styles.safe}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>How to play</Text>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {SECTIONS.map((sec, i) => (
          <Animated.View
            key={sec.title}
            entering={FadeInDown.delay(Math.min(i, 6) * 60).duration(350)}
            style={styles.card}
          >
            <Text style={styles.cardTitle}>
              {sec.icon} {sec.title}
            </Text>
            {sec.body.map((p) => (
              <Text key={p} style={styles.p}>
                {p}
              </Text>
            ))}
          </Animated.View>
        ))}
      </ScrollView>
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
    card: {
      backgroundColor: colors.panel,
      borderRadius: 16,
      padding: 16,
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTitle: { color: colors.gold, fontSize: 17, fontWeight: '800' },
    p: { color: colors.text, fontSize: 14, lineHeight: 21 },
  });
