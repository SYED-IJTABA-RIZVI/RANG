import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
const files = {
  shuffle: require('../../assets/sounds/shuffle.wav'),
  deal: require('../../assets/sounds/deal.wav'),
  play: require('../../assets/sounds/play.wav'),
  select: require('../../assets/sounds/select.wav'),
  turn: require('../../assets/sounds/turn.wav'),
  error: require('../../assets/sounds/error.wav'),
  trump: require('../../assets/sounds/trump.wav'),
  trickWin: require('../../assets/sounds/trickWin.wav'),
  trickLose: require('../../assets/sounds/trickLose.wav'),
  cut: require('../../assets/sounds/cut.wav'),
  roundWin: require('../../assets/sounds/roundWin.wav'),
  roundLose: require('../../assets/sounds/roundLose.wav'),
  matchWin: require('../../assets/sounds/matchWin.wav'),
  matchLose: require('../../assets/sounds/matchLose.wav'),
};
const KEY = 'rang.sound';
const players = {};
const cursor = {};
let enabled = true;
let ready = false;
/** Short effects get a small pool so rapid repeats (dealing) can overlap. */
const POOL = { deal: 4, play: 2, select: 2 };
function setup() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
}
export function play(name, volume = 1) {
  if (!enabled) return;
  try {
    setup();
    const pool = (players[name] ??= Array.from({ length: POOL[name] ?? 1 }, () => createAudioPlayer(files[name])));
    const i = (cursor[name] = ((cursor[name] ?? -1) + 1) % pool.length);
    const p = pool[i];
    p.volume = volume;
    void p.seekTo(0);
    p.play();
  } catch {
    // Audio must never break gameplay.
  }
}
/** `count` quick card flicks, one every `gapMs`. */
export function playDeal(count, gapMs = 85) {
  for (let i = 0; i < count; i++) setTimeout(() => play('deal', 0.5), i * gapMs);
}
export const soundEnabled = () => enabled;
export function setSoundEnabled(v) {
  enabled = v;
  void AsyncStorage.setItem(KEY, v ? '1' : '0');
}
export async function loadSoundPref() {
  const v = await AsyncStorage.getItem(KEY);
  enabled = v !== '0';
  return enabled;
}
