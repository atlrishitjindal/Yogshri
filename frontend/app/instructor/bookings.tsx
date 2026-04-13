import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function InstructorBookings() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/instructor/bookings');
        setBookings(data);
      } catch {}
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Student Bookings</Text>
      </View>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {bookings.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No bookings yet</Text>
          </View>
        ) : (
          bookings.map((b, i) => (
            <View key={b.id} testID={`instructor-booking-${i}`} style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{b.class_title}</Text>
                <Text style={styles.cardMeta}>{b.student_name} · {b.date} · {b.start_time}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Confirmed</Text>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline },
  list: { flex: 1, paddingHorizontal: SPACING.lg, marginTop: SPACING.md },
  emptyBox: { paddingVertical: SPACING.xxl, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 16 },
  card: { flexDirection: 'row', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, marginBottom: SPACING.md, alignItems: 'center' },
  cardInfo: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  cardMeta: { fontSize: 13, color: COLORS.textMuted },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, backgroundColor: 'rgba(16,185,129,0.15)' },
  badgeText: { fontSize: 11, color: COLORS.success, fontWeight: '600' },
});
