import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function AdminAnalytics() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/admin/analytics');
        setAnalytics(data);
      } catch {}
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity testID="analytics-back" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Analytics</Text>
      </View>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Grid */}
        <View style={styles.grid}>
          {[
            { label: 'Total Users', value: analytics?.total_users || 0, icon: 'people-outline' as const, color: '#818CF8' },
            { label: 'Students', value: analytics?.total_students || 0, icon: 'school-outline' as const, color: COLORS.success },
            { label: 'Instructors', value: analytics?.total_instructors || 0, icon: 'fitness-outline' as const, color: COLORS.warning },
            { label: 'Bookings', value: analytics?.total_bookings || 0, icon: 'calendar-outline' as const, color: '#F472B6' },
            { label: 'Active Subs', value: analytics?.active_subscriptions || 0, icon: 'card-outline' as const, color: '#34D399' },
            { label: 'Classes', value: analytics?.total_classes || 0, icon: 'grid-outline' as const, color: '#60A5FA' },
          ].map((stat, i) => (
            <View key={i} testID={`stat-${i}`} style={styles.statCard}>
              <Ionicons name={stat.icon} size={22} color={stat.color} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Revenue Chart (Mock) */}
        <View style={styles.revenueCard}>
          <Text style={styles.sectionTitle}>Revenue (Mock)</Text>
          <View style={styles.chartArea}>
            {analytics?.revenue_data?.map((r: any, i: number) => (
              <View key={i} style={styles.barCol}>
                <View style={[styles.bar, { height: Math.max((r.revenue / 4000) * 120, 10) }]} />
                <Text style={styles.barLabel}>{r.month}</Text>
                <Text style={styles.barValue}>${r.revenue}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline },
  content: { flex: 1, paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  statCard: { width: '47%', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, gap: 6 },
  statValue: { fontSize: 28, fontWeight: '200', color: COLORS.textHeadline },
  statLabel: { fontSize: 13, color: COLORS.textMuted },
  revenueCard: { marginTop: SPACING.lg, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.lg },
  sectionTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline, marginBottom: SPACING.md },
  chartArea: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 160 },
  barCol: { alignItems: 'center', flex: 1, gap: 4 },
  bar: { width: 28, borderRadius: 6, backgroundColor: COLORS.primary },
  barLabel: { fontSize: 11, color: COLORS.textMuted },
  barValue: { fontSize: 10, color: COLORS.primaryMuted },
});
