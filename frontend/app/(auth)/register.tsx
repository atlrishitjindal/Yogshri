import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, SPACING } from '../../utils/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register(email.trim(), password, name.trim(), role);
      router.replace('/(tabs)/home');
    } catch (e: any) {
      const detail = e.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.logo}>GLO</Text>
            <Text style={styles.title}>Begin your journey</Text>
            <Text style={styles.subtitle}>Create your account to get started</Text>
          </View>

          {error ? (
            <View style={styles.errorBox} testID="register-error">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.roleRow}>
              {['student', 'instructor'].map((r) => (
                <TouchableOpacity
                  key={r}
                  testID={`role-${r}-btn`}
                  style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                  onPress={() => setRole(r)}
                >
                  <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                    {r === 'student' ? 'Student' : 'Instructor'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                testID="register-name-input"
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                testID="register-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                testID="register-password-input"
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Min 6 characters"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
              />
            </View>

            <TouchableOpacity
              testID="register-submit-btn"
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.background} />
              ) : (
                <Text style={styles.submitText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            testID="go-to-login"
            style={styles.switchBtn}
            onPress={() => router.replace('/(auth)/login')}
          >
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchLink}>Sign In</Text>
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
  header: { marginTop: SPACING.xl },
  logo: { fontSize: 40, fontWeight: '200', color: COLORS.primary, letterSpacing: 16 },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline, marginTop: SPACING.lg },
  subtitle: { fontSize: 16, color: COLORS.textMuted, marginTop: SPACING.sm },
  errorBox: { backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1, borderColor: COLORS.error, borderRadius: 12, padding: SPACING.md, marginTop: SPACING.lg },
  errorText: { color: COLORS.error, fontSize: 14 },
  form: { marginTop: SPACING.xl, gap: SPACING.lg },
  roleRow: { flexDirection: 'row', gap: SPACING.md },
  roleBtn: { flex: 1, paddingVertical: 12, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle, alignItems: 'center' },
  roleBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  roleBtnText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '500' },
  roleBtnTextActive: { color: COLORS.background },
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
