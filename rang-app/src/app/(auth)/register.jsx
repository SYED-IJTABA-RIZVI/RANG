import { Link } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '../../ui/Screen';
import { useAuth } from '../../store/authStore';
import { Button } from '../../ui/Overlays';
import { useStyles } from '../../ui/theme';
import { makeAuthStyles } from '../../ui/authStyles';
/** Registration screen: creates an email account (name + email + password). */
export default function Register() {
  const { register, busy, error } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { c: colors, s } = useStyles(makeAuthStyles);
  return (
    <Screen style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(500)} style={s.head}>
            <Text style={s.logo}>Create account</Text>
            <Text style={s.tag}>Save your match history across devices</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(120).duration(500)} style={s.form}>
            <TextInput
              style={s.input}
              placeholder="Your name"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
            />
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
              placeholder="Password (min 6 characters)"
              placeholderTextColor={colors.muted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {!!error && <Text style={s.error}>{error}</Text>}
            <Button
              title={busy ? 'Creating…' : 'Register'}
              disabled={busy}
              onPress={() => void register(name, email, password)}
            />
            <Text style={s.link}>
              Already registered?{' '}
              <Link href="/login" style={{ color: colors.gold, fontWeight: '700' }}>
                Sign in
              </Link>
            </Text>
            <View />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
