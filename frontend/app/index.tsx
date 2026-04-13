import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING } from '../utils/theme';

const { width, height } = Dimensions.get('window');

export default function Welcome() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/(tabs)/home');
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>GLO</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="welcome-screen">
      <Image
        source={{ uri: 'https://static.prod-images.emergentagent.com/jobs/bf52023f-8438-4637-8748-77138bc02460/images/ceae4fb3741c83e6330443a867314f2be8697a7b8753140ae98c65746d8ea369.png' }}
        style={styles.backgroundImage}
      />
      <LinearGradient
        colors={['transparent', 'rgba(5,5,5,0.6)', 'rgba(5,5,5,0.95)']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <Text style={styles.logo}>GLO</Text>
          <Text style={styles.tagline}>STUDIO</Text>
          <Text style={styles.subtitle}>Find your balance.{'\n'}Transform your practice.</Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              testID="get-started-btn"
              style={styles.primaryButton}
              onPress={() => router.push('/(auth)/register')}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
            </TouchableOpacity>

            <TouchableOpacity
              testID="sign-in-btn"
              style={styles.secondaryButton}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryButtonText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 48,
    fontWeight: '200',
    color: COLORS.primary,
    letterSpacing: 16,
  },
  backgroundImage: {
    width: width,
    height: height,
    position: 'absolute',
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl + 20,
  },
  logo: {
    fontSize: 56,
    fontWeight: '200',
    color: COLORS.textHeadline,
    letterSpacing: 20,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primaryMuted,
    letterSpacing: 8,
    marginTop: SPACING.xs,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textBody,
    lineHeight: 28,
    marginTop: SPACING.lg,
  },
  buttonContainer: {
    marginTop: SPACING.xl,
    gap: SPACING.md,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 9999,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingVertical: 16,
    borderRadius: 9999,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textBody,
    fontSize: 16,
    fontWeight: '500',
  },
});
