import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useScreenInsets } from './Screen';
import { useAuth } from '../store/authStore';
import { useDrawer } from '../store/drawerStore';
import { useStyles } from './theme';
// Menu entries: icon, label and the route each one opens.
const ITEMS = [
  { icon: '🏠', label: 'Home', href: '/' },
  { icon: '👤', label: 'Profile & trophies', href: '/profile' },
  { icon: '📜', label: 'Match history', href: '/history' },
  { icon: '⚙️', label: 'Settings', href: '/settings' },
  { icon: '❓', label: 'How to play', href: '/how-to-play' },
];
/** Slide-in side drawer, opened from the hamburger button or a swipe from the left edge on Home. */
export function AppDrawer() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  const { width } = useWindowDimensions();
  // Drawer width: up to 310px, but never more than 82% of the screen.
  const panelW = Math.min(310, width * 0.82);
  const { open, show, hide } = useDrawer();
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const pathname = usePathname();
  const pad = useScreenInsets();
  // Horizontal position of the panel: -panelW = fully hidden, 0 = fully open.
  const x = useSharedValue(-panelW);
  // The panel stays mounted while sliding out so the exit animation can finish.
  const [mounted, setMounted] = useState(false);
  // Ref copy of the width so animated styles always read the latest value.
  const panelWRef = useRef(panelW);
  panelWRef.current = panelW;
  // Slide in when `open` becomes true, slide out when false.
  useEffect(() => {
    if (open) {
      setMounted(true);
      x.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
      return;
    }
    x.value = withTiming(-panelW, { duration: 220, easing: Easing.in(Easing.cubic) });
    const id = setTimeout(() => setMounted(false), 240); // unmount once the slide-out has finished
    return () => clearTimeout(id);
  }, [open]);
  // Gesture on the open panel: swipe left (far enough or fast enough) to close, otherwise snap back.
  const close = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => {
          x.value = Math.min(0, g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx < -60 || g.vx < -0.5) hide();
          else x.value = withTiming(0, { duration: 150 });
        },
      }),
    [],
  );
  // Gesture on a thin strip at the left edge of Home: swipe right to open the drawer.
  const edge = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx > 10 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_, g) => {
          if (g.dx > 50) show();
        },
      }),
    [],
  );
  // Panel slides with x; the dark backdrop fades as the panel moves away (opacity 1 -> 0).
  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const backdrop = useAnimatedStyle(() => ({ opacity: 1 + x.value / panelWRef.current }));
  // Navigate to a menu item. Home dismisses back to the root of the stack instead of stacking a new copy.
  const go = (href) => {
    Haptics.selectionAsync().catch(() => undefined);
    hide();
    if (href === pathname) return;
    if (href === '/') router.dismissTo('/');
    else router.push(href);
  };
  return (
    <>
      {pathname === '/' && !mounted && <View style={styles.edge} {...edge.panHandlers} />}
      {mounted && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, backdrop]}>
            <Pressable style={{ flex: 1 }} onPress={hide} accessibilityLabel="Close menu" />
          </Animated.View>
          <Animated.View style={[styles.panel, { width: panelW }, panelStyle]} {...close.panHandlers}>
            <View style={{ flex: 1, paddingTop: pad.top, paddingBottom: pad.bottom }}>
              <View style={styles.head}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{(user?.name ?? '?').slice(0, 1).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {user?.name}
                  </Text>
                  <Text style={styles.sub} numberOfLines={1}>
                    {user?.guest ? 'Guest player' : user?.email}
                  </Text>
                </View>
              </View>
              <View style={{ flex: 1, paddingTop: 8 }}>
                {ITEMS.map((it) => (
                  <Pressable
                    key={it.href}
                    onPress={() => go(it.href)}
                    style={({ pressed }) => [
                      styles.item,
                      pathname === it.href && styles.itemOn,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text style={styles.icon}>{it.icon}</Text>
                    <Text style={[styles.itemText, pathname === it.href && { color: colors.gold }]}>{it.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  hide();
                  void signOut();
                }}
                style={({ pressed }) => [styles.item, styles.logout, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.icon}>🚪</Text>
                <Text style={[styles.itemText, { color: colors.red }]}>Log out</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}
    </>
  );
}
/** Hamburger button that opens the drawer. */
export function MenuButton() {
  const { s: styles } = useStyles(makeStyles);
  const show = useDrawer((s) => s.show);
  return (
    <Pressable onPress={show} hitSlop={10} style={styles.menuBtn} accessibilityLabel="Open menu">
      <Text style={styles.menuIcon}>☰</Text>
    </Pressable>
  );
}
// Drawer and menu button styles from the active palette.
const makeStyles = (colors) =>
  StyleSheet.create({
    edge: { position: 'absolute', left: 0, top: 80, bottom: 80, width: 18 },
    panel: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      backgroundColor: colors.panel,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      shadowColor: '#000',
      shadowOpacity: 0.4,
      shadowRadius: 16,
      elevation: 16,
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 18,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
    name: { color: colors.text, fontSize: 17, fontWeight: '800' },
    sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
    item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 20 },
    itemOn: { backgroundColor: colors.panelAlt },
    icon: { fontSize: 20, width: 28, textAlign: 'center' },
    itemText: { color: colors.text, fontSize: 16, fontWeight: '600' },
    logout: { borderTopWidth: 1, borderTopColor: colors.border },
    menuBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.panelAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    menuIcon: { color: colors.text, fontSize: 20 },
  });
