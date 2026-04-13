import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, SPACING } from '../../utils/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)/home');
    } catch (e: any) {
      const detail = e.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.logo}>GLO</Text>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to continue your practice</Text>
          </View>

          {error ? (
            <View style={styles.errorBox} testID="login-error">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                testID="login-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                testID="login-password-input"
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
              />
            </View>

            <TouchableOpacity
              testID="login-submit-btn"
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.background} />
              ) : (
                <Text style={styles.submitText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            testID="go-to-register"
            style={styles.switchBtn}
            onPress={() => router.replace('/(auth)/register')}
          >
            <Text style={styles.switchText}>
              Don't have an account? <Text style={styles.switchLink}>Sign Up</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  backBtn: { paddingVertical: SPACING.sm },
  backText: { color: COLORS.primaryMuted, fontSize: 16 },
  header: { marginTop: SPACING.xxl },
  logo: { fontSize: 40, fontWeight: '200', color: COLORS.primary, letterSpacing: 16 },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline, marginTop: SPACING.lg },
  subtitle: { fontSize: 16, color: COLORS.textMuted, marginTop: SPACING.sm },
  errorBox: { backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1, borderColor: COLORS.error, borderRadius: 12, padding: SPACING.md, marginTop: SPACING.lg },
  errorText: { color: COLORS.error, fontSize: 14 },
  form: { marginTop: SPACING.xl, gap: SPACING.lg },
  inputGroup: { gap: SPACING.sm },
  label: { color: COLORS.textBody, fontSize: 14, fontWeight: '500' },
  input: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 12, paddingHorizontal: SPACING.md, paddingVertical: 14, color: COLORS.textHeadline, fontSize: 16 },
  submitBtn: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 9999, alignItems: 'center', marginTop: SPACING.sm },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { color: COLORS.background, fontSize: 16, fontWeight: '600' },
  switchBtn: { alignItems: 'center', marginTop: SPACING.xl, paddingBottom: SPACING.xl },
  switchText: { color: COLORS.textMuted, fontSize: 14 },
  switchLink: { color: COLORS.primary, fontWeight: '600' },
});
