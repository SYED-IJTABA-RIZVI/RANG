import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { useAuth } from '../../store/authStore';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settingsStore';
import { MenuButton } from '../../ui/Drawer';
import { Button } from '../../ui/Overlays';
import { useStyles } from '../../ui/theme';
/** Home/menu screen: start a match, open how-to-play, history, settings, or log out. */
export default function Home() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const { user, signOut } = useAuth();
  const config = useSettings((s) => s.config);
  const newMatch = useGame((s) => s.newMatch);
  // During sign-out the user briefly becomes null before the route guard redirects.
  if (!user) return null;
  return (
    <Screen style={styles.safe}>
      <View style={styles.menuBtn}>
        <MenuButton />
      </View>
      <Animated.View entering={FadeInDown.duration(500)} style={styles.head}>
        <Text style={styles.suits}>♠ ♥ ♣ ♦</Text>
        <Text style={styles.logo}>RANG</Text>
        <Text style={styles.hi}>
          Welcome, {user.name}
          {user.guest ? ' (guest)' : ''}
        </Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150).duration(500)} style={styles.menu}>
        <Button
          title={`New match · first to ${config.matchTarget}`}
          onPress={() => {
            newMatch(config, user);
            router.push('/game');
          }}
        />
        <Button title="How to play" kind="ghost" onPress={() => router.push('/how-to-play')} />
        <Button title="Match history" kind="ghost" onPress={() => router.push('/history')} />
        <Button title="Settings" kind="ghost" onPress={() => router.push('/settings')} />
        <Button title="Log out" kind="ghost" onPress={() => void signOut()} />
      </Animated.View>
      {user.local && <Text style={styles.note}>History is stored on this device only.</Text>}
    </Screen>
  );
}
// Styles are built from the active colour theme (light/dark) via useStyles().
const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 36 },
    head: { alignItems: 'center' },
    suits: { color: colors.muted, fontSize: 22, letterSpacing: 6 },
    logo: { color: colors.gold, fontSize: 56, fontWeight: '900', letterSpacing: 8 },
    hi: { color: colors.text, fontSize: 16, marginTop: 4 },
    menu: { gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center' },
    menuBtn: { position: 'absolute', top: 14, left: 16 },
    note: { color: colors.muted, textAlign: 'center', fontSize: 12 },
  });
