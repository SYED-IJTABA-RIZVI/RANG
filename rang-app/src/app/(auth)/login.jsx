import { Link } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { isFirebaseConfigured, useAuth } from '../../store/authStore';
import { Button } from '../../ui/Overlays';
import { useStyles } from '../../ui/theme';
import { makeAuthStyles } from '../../ui/authStyles';
/** Login screen: email/password sign-in, password reset, or continue as guest. */
export default function Login() {
  const { c: colors, s } = useStyles(makeAuthStyles);
  const { login, guest, resetPassword, busy, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Local form state; `info` holds the green confirmation text (e.g. reset email sent).
  const [info, setInfo] = useState('');
  return (
    <Screen style={s.safe}>
      {/* Keeps inputs visible above the keyboard on iOS (Android handles it natively). */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(500)} style={s.head}>
            <Text style={s.logo}>♠ ♥ RANG ♦ ♣</Text>
            <Text style={s.tag}>Court Piece · 4 players · 2 teams</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(120).duration(500)} style={s.form}>
            <TextInput
              style={s.input}
              placeholder="Email"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={s.input}
              placeholder="Password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {!!error && <Text style={s.error}>{error}</Text>}
            {!!info && <Text style={s.info}>{info}</Text>}
            <Button
              title={busy ? 'Signing in…' : 'Sign in'}
              disabled={busy}
              onPress={() => void login(email, password)}
            />
            <Text
              style={s.link}
              // Only show the success note if the reset email was actually sent.
              onPress={async () => setInfo((await resetPassword(email)) ? 'Password reset email sent.' : '')}
            >
              Forgot password?
            </Text>
            <View style={s.divider}>
              <View style={s.line} />
              <Text style={s.or}>or</Text>
              <View style={s.line} />
            </View>
            <Button title="Play as guest" kind="ghost" disabled={busy} onPress={() => void guest()} />
            <Text style={s.link}>
              New here?{' '}
              <Link href="/register" style={{ color: colors.gold, fontWeight: '700' }}>
                Create an account
              </Link>
            </Text>
            {/* Hint shown when no Firebase keys exist: only guest play works. */}
            {!isFirebaseConfigured && (
              <Text style={s.note}>
                Firebase keys not set: accounts are disabled, guest play saves history on this device.
              </Text>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
