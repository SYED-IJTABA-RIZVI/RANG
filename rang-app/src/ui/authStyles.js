import { StyleSheet } from 'react-native';
// Shared styles for the login and register screens, built from the active palette
// (pass to useStyles()).
export const makeAuthStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    scroll: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
    head: { alignItems: 'center', gap: 6 },
    logo: { color: colors.gold, fontSize: 30, fontWeight: '900', letterSpacing: 2 },
    tag: { color: colors.muted, fontSize: 13 },
    form: { gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center' },
    input: {
      backgroundColor: colors.panelAlt,
      color: colors.text,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 13,
      fontSize: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    error: { color: colors.red, textAlign: 'center' },
    info: { color: colors.green, textAlign: 'center' },
    link: { color: colors.muted, textAlign: 'center', marginTop: 4 },
    divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    line: { flex: 1, height: 1, backgroundColor: colors.border },
    or: { color: colors.muted },
    note: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 6 },
  });
