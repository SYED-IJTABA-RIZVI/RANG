// Settings screen: appearance, sound, and the gameplay rule options (see engine/config.js).
// Rule changes are saved immediately and apply to the next match.
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Screen } from '../../ui/Screen';
import { setSoundEnabled, soundEnabled } from '../../audio/sound';
import { useSettings } from '../../store/settingsStore';
import { Button } from '../../ui/Overlays';
import { useStyles, useThemeStore } from '../../ui/theme';
/** Row with a -/+ stepper clamped to [min, max]; calls onChange with the new number. */
function Stepper({ label, hint, value, min, max, onChange }) {
  const { c: colors, s: styles } = useStyles(makeStyles);
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <Pressable style={styles.step} onPress={() => onChange(Math.max(min, value - 1))} hitSlop={8}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable style={styles.step} onPress={() => onChange(Math.min(max, value + 1))} hitSlop={8}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}
/** Settings screen component. */
export default function Settings() {
  const { c: colors, s: styles } = useStyles(makeStyles);
  // Game rule config store (persisted automatically on every update).
  const { config, update, reset } = useSettings();
  // Local mirror of the sound setting so the switch re-renders.
  const [sound, setSound] = React.useState(soundEnabled());
  // Theme mode: light | dark | system.
  const { mode, setMode } = useThemeStore();
  // Build an onChange handler that updates a single config field, e.g. set('matchTarget').
  const set = (k) => (v) => update({ [k]: v });
  return (
    <Screen style={styles.safe}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <Text style={styles.section}>General</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Appearance</Text>
            <Text style={styles.hint}>Light, dark, or follow your device</Text>
          </View>
          <View style={styles.seg}>
            {['light', 'dark', 'system'].map((m) => (
              <Pressable key={m} onPress={() => setMode(m)} style={[styles.segBtn, mode === m && styles.segOn]}>
                <Text style={[styles.segText, mode === m && { color: colors.onGold }]}>
                  {m === 'system' ? 'Auto' : m === 'light' ? 'Light' : 'Dark'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Sound effects</Text>
            <Text style={styles.hint}>Shuffle, deal, card play and win sounds</Text>
          </View>
          <Switch
            value={sound}
            onValueChange={(v) => {
              setSound(v);
              setSoundEnabled(v);
            }}
            trackColor={{ true: colors.goldDark }}
            thumbColor={sound ? colors.gold : '#ccc'}
          />
        </View>

        <Text style={[styles.section, { marginTop: 14 }]}>Gameplay options</Text>
        <Text style={styles.note}>Apply to the next match you start.</Text>

        <Text style={styles.subsection}>Match & scoring</Text>
        <Stepper
          label="Match target"
          hint="Points needed to win the match"
          value={config.matchTarget}
          min={1}
          max={25}
          onChange={set('matchTarget')}
        />
        <Stepper
          label="Normal win"
          hint="Points for taking 7+ tricks"
          value={config.normalWinPoints}
          min={1}
          max={5}
          onChange={set('normalWinPoints')}
        />
        <Stepper
          label="Seven in a row"
          hint="Bonus for winning the first 7 tricks (0 = off)"
          value={config.earlyWinBonus}
          min={0}
          max={10}
          onChange={set('earlyWinBonus')}
        />
        <Stepper
          label="Court"
          hint="Points for winning all 13 tricks"
          value={config.courtBonus}
          min={1}
          max={13}
          onChange={set('courtBonus')}
        />

        <Text style={styles.subsection}>Bidding</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Bidding</Text>
            <Text style={styles.hint}>Every player calls a number of tricks after seeing 5 cards</Text>
          </View>
          <Switch
            value={config.bidding}
            onValueChange={(v) => update({ bidding: v })}
            trackColor={{ true: colors.goldDark }}
            thumbColor={config.bidding ? colors.gold : '#ccc'}
          />
        </View>
        {config.bidding && (
          <Stepper
            label="Bid bonus"
            hint="Points for a team that meets its combined bid"
            value={config.bidBonus}
            min={0}
            max={5}
            onChange={set('bidBonus')}
          />
        )}

        <Text style={styles.subsection}>Variants</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Hidden Rang</Text>
            <Text style={styles.hint}>Trump stays secret from the other team until someone cannot follow suit</Text>
          </View>
          <Switch
            value={config.hiddenRang}
            onValueChange={(v) => update({ hiddenRang: v })}
            trackColor={{ true: colors.goldDark }}
            thumbColor={config.hiddenRang ? colors.gold : '#ccc'}
          />
        </View>

        <View style={{ height: 6 }} />
        <Button title="Reset gameplay options" kind="ghost" onPress={reset} />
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
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.panel,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    label: { color: colors.text, fontWeight: '700', fontSize: 15 },
    hint: { color: colors.muted, fontSize: 12, marginTop: 2 },
    step: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.panelAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepText: { color: colors.gold, fontSize: 20, fontWeight: '800' },
    value: { color: colors.text, fontSize: 18, fontWeight: '800', minWidth: 24, textAlign: 'center' },
    seg: { flexDirection: 'row', backgroundColor: colors.panelAlt, borderRadius: 12, padding: 3 },
    segBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
    segOn: { backgroundColor: colors.gold },
    segText: { color: colors.text, fontSize: 12, fontWeight: '700' },
    section: { color: colors.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
    subsection: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 6 },
    note: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  });
