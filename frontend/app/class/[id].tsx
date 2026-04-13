import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

const { width } = Dimensions.get('window');

export default function ClassDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [cls, setCls] = useState<any>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [clsRes, schRes] = await Promise.all([
          api.get(`/classes/${id}`),
          api.get('/schedules', { params: { class_id: id } }),
        ]);
        setCls(clsRes.data);
        setSchedules(schRes.data);
      } catch {}
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  const bookSession = async (scheduleId: string) => {
    setBooking(scheduleId);
    try {
      await api.post('/bookings', { schedule_id: scheduleId });
      Alert.alert('Booked!', 'Your session has been confirmed.');
      const { data } = await api.get('/schedules', { params: { class_id: id } });
      setSchedules(data);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Could not book');
    } finally {
      setBooking('');
    }
  };

  if (loading) {
    return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  if (!cls) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.errorText}>Class not found</Text>
      </SafeAreaView>
    );
  }

  const difficultyColor = cls.difficulty === 'Beginner' ? COLORS.success : cls.difficulty === 'Advanced' ? COLORS.error : COLORS.warning;

  return (
    <View style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={{ uri: cls.image_url || 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=800' }} style={styles.heroImage} />
          <LinearGradient colors={['rgba(5,5,5,0.3)', 'rgba(5,5,5,0.95)']} style={styles.heroOverlay}>
            <SafeAreaView edges={['top']}>
              <TouchableOpacity testID="class-back-btn" style={styles.backBtn} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color={COLORS.textHeadline} />
              </TouchableOpacity>
            </SafeAreaView>
            <View style={styles.heroContent}>
              <Text style={styles.heroCategory}>{cls.category}</Text>
              <Text style={styles.heroTitle}>{cls.title}</Text>
              <View style={styles.heroMeta}>
                <View style={styles.metaChip}>
                  <Ionicons name="time-outline" size={14} color={COLORS.primaryMuted} />
                  <Text style={styles.metaText}>{cls.duration} min</Text>
                </View>
                <View style={[styles.metaChip, { borderColor: difficultyColor }]}>
                  <View style={[styles.diffDot, { backgroundColor: difficultyColor }]} />
                  <Text style={[styles.metaText, { color: difficultyColor }]}>{cls.difficulty}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.content}>
          {/* Instructor */}
          <View style={styles.instructorRow}>
            <Image source={{ uri: 'https://images.unsplash.com/photo-1589860518300-9eac95f784d9?w=100' }} style={styles.instructorAvatar} />
            <View>
              <Text style={styles.instructorName}>{cls.instructor_name || 'Instructor'}</Text>
              <Text style={styles.instructorLabel}>Instructor</Text>
            </View>
          </View>

          {/* Description */}
          <View style={styles.descBox}>
            <Text style={styles.descTitle}>About this class</Text>
            <Text style={styles.descText}>{cls.description}</Text>
          </View>

          {/* Schedule */}
          <View style={styles.scheduleSection}>
            <Text style={styles.descTitle}>Upcoming Sessions</Text>
            {schedules.length === 0 ? (
              <Text style={styles.noSessions}>No upcoming sessions</Text>
            ) : (
              schedules.slice(0, 10).map((s, i) => (
                <View key={s.id} testID={`class-schedule-${i}`} style={styles.scheduleRow}>
                  <View style={styles.scheduleInfo}>
                    <Text style={styles.scheduleDate}>{s.date}</Text>
                    <Text style={styles.scheduleTime}>{s.start_time} - {s.end_time}</Text>
                    <Text style={styles.scheduleSpots}>{s.max_capacity - s.booked_count} / {s.max_capacity} spots</Text>
                  </View>
                  <TouchableOpacity
                    testID={`class-book-${i}`}
                    style={[styles.bookBtn, s.booked_count >= s.max_capacity && styles.bookBtnFull]}
                    onPress={() => bookSession(s.id)}
                    disabled={s.booked_count >= s.max_capacity || booking === s.id}
                  >
                    {booking === s.id ? (
                      <ActivityIndicator size="small" color={COLORS.background} />
                    ) : (
                      <Text style={styles.bookBtnText}>
                        {s.booked_count >= s.max_capacity ? 'Full' : 'Book'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: COLORS.textMuted, fontSize: 16, textAlign: 'center', marginTop: SPACING.xxl },
  hero: { width, height: 360 },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between' },
  backBtn: { marginLeft: SPACING.lg, marginTop: SPACING.sm, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  heroContent: { padding: SPACING.lg },
  heroCategory: { fontSize: 11, color: COLORS.primaryMuted, letterSpacing: 3, fontWeight: '700' },
  heroTitle: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline, marginTop: 6 },
  heroMeta: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle },
  metaText: { fontSize: 13, color: COLORS.primaryMuted },
  diffDot: { width: 6, height: 6, borderRadius: 3 },
  content: { paddingHorizontal: SPACING.lg },
  instructorRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.lg },
  instructorAvatar: { width: 44, height: 44, borderRadius: 22 },
  instructorName: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  instructorLabel: { fontSize: 13, color: COLORS.textMuted },
  descBox: { marginTop: SPACING.lg },
  descTitle: { fontSize: 18, fontWeight: '400', color: COLORS.textHeadline, marginBottom: SPACING.sm },
  descText: { fontSize: 15, color: COLORS.textBody, lineHeight: 24 },
  scheduleSection: { marginTop: SPACING.lg },
  noSessions: { color: COLORS.textMuted, fontSize: 14 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 12, padding: SPACING.md, marginTop: SPACING.sm },
  scheduleInfo: { flex: 1, gap: 2 },
  scheduleDate: { fontSize: 14, fontWeight: '500', color: COLORS.textHeadline },
  scheduleTime: { fontSize: 13, color: COLORS.textMuted },
  scheduleSpots: { fontSize: 12, color: COLORS.primaryMuted },
  bookBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 9999, backgroundColor: COLORS.primary },
  bookBtnFull: { backgroundColor: COLORS.surface2 },
  bookBtnText: { color: COLORS.background, fontSize: 14, fontWeight: '600' },
});
