import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showPlans, setShowPlans] = useState(false);
  const [subscribing, setSubscribing] = useState('');

  const fetchData = async () => {
    try {
      const [subRes, plansRes, progressRes] = await Promise.all([
        api.get('/subscriptions/me'),
        api.get('/subscription-plans'),
        api.get('/progress'),
      ]);
      setSubscription(subRes.data);
      setPlans(plansRes.data);
      setProgress(progressRes.data);
    } catch {}
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const handleSubscribe = async (planId: string) => {
    setSubscribing(planId);
    try {
      await api.post('/subscriptions', { plan: planId });
      Alert.alert('Subscribed!', 'Your subscription is now active.');
      fetchData();
      setShowPlans(false);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Could not subscribe');
    } finally {
      setSubscribing('');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => {
        await logout();
        setTimeout(() => router.replace('/'), 100);
      }},
    ]);
  };

  if (loading) {
    return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  const isAdmin = user?.role === 'admin';
  const isInstructor = user?.role === 'instructor';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarBox}>
            <Ionicons name="person" size={28} color={COLORS.primaryMuted} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {/* Progress Card */}
        {progress && (
          <View style={styles.progressCard}>
            <Text style={styles.sectionTitle}>Your Progress</Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{progress.completed_sessions}</Text>
                <Text style={styles.statLabel}>Sessions</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{progress.streak_days}</Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{progress.minutes_practiced}</Text>
                <Text style={styles.statLabel}>Minutes</Text>
              </View>
            </View>
          </View>
        )}

        {/* Subscription */}
        <View style={styles.subCard}>
          <View style={styles.subHeader}>
            <Text style={styles.sectionTitle}>Subscription</Text>
            {subscription?.plan !== 'none' && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            )}
          </View>
          {subscription?.plan !== 'none' ? (
            <View style={styles.currentPlan}>
              <Text style={styles.planName}>{subscription?.plan_name || subscription?.plan} Plan</Text>
              <Text style={styles.planPrice}>${subscription?.price}/mo</Text>
            </View>
          ) : (
            <Text style={styles.noPlan}>No active subscription</Text>
          )}
          <TouchableOpacity testID="view-plans-btn" style={styles.plansBtn} onPress={() => setShowPlans(!showPlans)}>
            <Text style={styles.plansBtnText}>{showPlans ? 'Hide Plans' : 'View Plans'}</Text>
          </TouchableOpacity>
        </View>

        {/* Plans */}
        {showPlans && (
          <View style={styles.plansGrid}>
            {plans.map((plan) => (
              <View key={plan.plan_id} style={[styles.planCard, plan.is_popular && styles.planCardPopular]}>
                {plan.is_popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>POPULAR</Text>
                  </View>
                )}
                <Text style={styles.planCardName}>{plan.name}</Text>
                <Text style={styles.planCardPrice}>${plan.price}<Text style={styles.planCardPer}>/mo</Text></Text>
                <View style={styles.featuresList}>
                  {plan.features.map((f: string, i: number) => (
                    <View key={i} style={styles.featureRow}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                      <Text style={styles.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>
                <TouchableOpacity
                  testID={`subscribe-${plan.plan_id}`}
                  style={[styles.subscribeBtn, subscription?.plan === plan.plan_id && styles.subscribeBtnActive]}
                  onPress={() => subscription?.plan !== plan.plan_id && handleSubscribe(plan.plan_id)}
                  disabled={subscription?.plan === plan.plan_id || subscribing === plan.plan_id}
                >
                  {subscribing === plan.plan_id ? (
                    <ActivityIndicator size="small" color={COLORS.background} />
                  ) : (
                    <Text style={styles.subscribeBtnText}>
                      {subscription?.plan === plan.plan_id ? 'Current' : 'Subscribe'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Admin/Instructor Links */}
        {(isAdmin || isInstructor) && (
          <View style={styles.roleSection}>
            <Text style={styles.sectionTitle}>{isAdmin ? 'Admin' : 'Instructor'} Panel</Text>
            {isAdmin && (
              <>
                <TouchableOpacity testID="admin-users-btn" style={styles.menuItem} onPress={() => router.push('/admin/users' as any)}>
                  <Ionicons name="people-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.menuItemText}>Manage Users</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity testID="admin-analytics-btn" style={styles.menuItem} onPress={() => router.push('/admin/analytics' as any)}>
                  <Ionicons name="bar-chart-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.menuItemText}>Analytics</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              </>
            )}
            {isInstructor && (
              <>
                <TouchableOpacity testID="instructor-classes-btn" style={styles.menuItem} onPress={() => router.push('/instructor/classes' as any)}>
                  <Ionicons name="fitness-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.menuItemText}>My Classes</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity testID="instructor-schedule-btn" style={styles.menuItem} onPress={() => router.push('/instructor/schedule' as any)}>
                  <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.menuItemText}>Create Schedule / Live</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity testID="instructor-bookings-btn" style={styles.menuItem} onPress={() => router.push('/instructor/bookings' as any)}>
                  <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.menuItemText}>Student Bookings</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Logout */}
        <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1 },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline },
  userCard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, marginTop: SPACING.lg, gap: SPACING.md },
  avatarBox: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  userInfo: { flex: 1 },
  userName: { fontSize: 20, fontWeight: '400', color: COLORS.textHeadline },
  userEmail: { fontSize: 14, color: COLORS.textMuted, marginTop: 2 },
  roleBadge: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999, backgroundColor: COLORS.surface2, borderWidth: 1, borderColor: COLORS.borderSubtle },
  roleText: { fontSize: 10, color: COLORS.primaryMuted, fontWeight: '700', letterSpacing: 1 },
  progressCard: { marginHorizontal: SPACING.lg, marginTop: SPACING.lg, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md },
  sectionTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline, marginBottom: SPACING.md },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statBox: { alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline },
  statLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  subCard: { marginHorizontal: SPACING.lg, marginTop: SPACING.lg, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md },
  subHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999, backgroundColor: 'rgba(16,185,129,0.15)' },
  activeBadgeText: { fontSize: 11, color: COLORS.success, fontWeight: '600' },
  currentPlan: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planName: { fontSize: 18, fontWeight: '400', color: COLORS.textHeadline },
  planPrice: { fontSize: 18, fontWeight: '300', color: COLORS.primary },
  noPlan: { color: COLORS.textMuted, fontSize: 14 },
  plansBtn: { marginTop: SPACING.md, paddingVertical: 10, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle, alignItems: 'center' },
  plansBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '500' },
  plansGrid: { paddingHorizontal: SPACING.lg, marginTop: SPACING.md, gap: SPACING.md },
  planCard: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.lg },
  planCardPopular: { borderColor: COLORS.primary },
  popularBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999, backgroundColor: COLORS.primary, marginBottom: SPACING.sm },
  popularText: { fontSize: 10, color: COLORS.background, fontWeight: '700', letterSpacing: 1 },
  planCardName: { fontSize: 20, fontWeight: '400', color: COLORS.textHeadline },
  planCardPrice: { fontSize: 32, fontWeight: '200', color: COLORS.textHeadline, marginTop: 4 },
  planCardPer: { fontSize: 14, color: COLORS.textMuted },
  featuresList: { marginTop: SPACING.md, gap: SPACING.sm },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  featureText: { fontSize: 14, color: COLORS.textBody },
  subscribeBtn: { marginTop: SPACING.md, paddingVertical: 12, borderRadius: 9999, backgroundColor: COLORS.primary, alignItems: 'center' },
  subscribeBtnActive: { backgroundColor: COLORS.surface2 },
  subscribeBtnText: { color: COLORS.background, fontSize: 14, fontWeight: '600' },
  roleSection: { marginHorizontal: SPACING.lg, marginTop: SPACING.lg },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.borderSubtle },
  menuItemText: { flex: 1, fontSize: 16, color: COLORS.textBody },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, marginHorizontal: SPACING.lg, marginTop: SPACING.xl, paddingVertical: 14, borderRadius: 9999, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  logoutText: { color: COLORS.error, fontSize: 16, fontWeight: '500' },
});
