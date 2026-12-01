// Sound effects via expo-audio. Players are created lazily and reused; all errors are swallowed
// so audio can never crash the game.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
// Static require() map (Metro needs literal paths) from effect name to bundled .wav.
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
// AsyncStorage key for the on/off preference.
const KEY = 'rang.sound';
// name -> pool of audio players; `cursor` is the round-robin index into each pool.
const players = {};
const cursor = {};
// Master mute switch and one-time audio-mode setup flag.
let enabled = true;
let ready = false;
/** Short effects get a small pool so rapid repeats (dealing) can overlap. */
const POOL = { deal: 4, play: 2, select: 2 };
/** One-time audio session config: play even in iOS silent mode, mix with other apps. */
function setup() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
}
/** Play a named effect at the given volume (0..1). */
export function play(name, volume = 1) {
  if (!enabled) return;
  try {
    setup();
    // Lazily create the pool, then rotate through it so overlapping plays do not cut each other off.
    const pool = (players[name] ??= Array.from({ length: POOL[name] ?? 1 }, () => createAudioPlayer(files[name])));
    const i = (cursor[name] = ((cursor[name] ?? -1) + 1) % pool.length);
    const p = pool[i];
    p.volume = volume;
    // Rewind in case the previous play has not finished.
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
/** Current mute state. */
export const soundEnabled = () => enabled;
/** Toggle sound and remember the choice. */
export function setSoundEnabled(v) {
  enabled = v;
  void AsyncStorage.setItem(KEY, v ? '1' : '0');
}
/** Restore the saved preference at startup (defaults to on). */
export async function loadSoundPref() {
  const v = await AsyncStorage.getItem(KEY);
  enabled = v !== '0';
  return enabled;
}
