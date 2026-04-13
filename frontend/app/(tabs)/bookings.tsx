import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function Bookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'available'>('upcoming');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/bookings');
      setBookings(data);
    } catch {}
  };

  const fetchSchedules = async () => {
    try {
      const { data } = await api.get('/schedules', { params: { date: selectedDate } });
      setSchedules(data);
    } catch {}
  };

  const fetchAll = async () => {
    await Promise.all([fetchBookings(), fetchSchedules()]);
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { fetchAll(); }, [selectedDate]));

  const bookSession = async (scheduleId: string) => {
    try {
      await api.post('/bookings', { schedule_id: scheduleId });
      Alert.alert('Booked!', 'Your session has been confirmed.');
      fetchAll();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Could not book session');
    }
  };

  const cancelBooking = async (bookingId: string) => {
    Alert.alert('Cancel Booking', 'Are you sure?', [
      { text: 'No' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.put(`/bookings/${bookingId}/cancel`);
            fetchAll();
          } catch {}
        },
      },
    ]);
  };

  const getDates = () => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push({
        full: d.toISOString().split('T')[0],
        day: d.toLocaleDateString('en', { weekday: 'short' }),
        date: d.getDate(),
      });
    }
    return dates;
  };

  const confirmedBookings = bookings.filter(b => b.status === 'confirmed' && b.date >= new Date().toISOString().split('T')[0]);

  if (loading) {
    return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Schedule</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['upcoming', 'available'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            testID={`tab-${tab}`}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'upcoming' ? `My Bookings (${confirmedBookings.length})` : 'Available'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'available' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll} contentContainerStyle={styles.dateContent}>
          {getDates().map((d) => (
            <TouchableOpacity
              key={d.full}
              testID={`date-${d.full}`}
              style={[styles.dateChip, selectedDate === d.full && styles.dateChipActive]}
              onPress={() => setSelectedDate(d.full)}
            >
              <Text style={[styles.dateDay, selectedDate === d.full && styles.dateDayActive]}>{d.day}</Text>
              <Text style={[styles.dateNum, selectedDate === d.full && styles.dateNumActive]}>{d.date}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <ScrollView
        style={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={COLORS.primary} />}
      >
        {activeTab === 'upcoming' ? (
          confirmedBookings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No upcoming bookings</Text>
              <TouchableOpacity testID="browse-classes-btn" style={styles.emptyBtn} onPress={() => setActiveTab('available')}>
                <Text style={styles.emptyBtnText}>Browse Available Sessions</Text>
              </TouchableOpacity>
            </View>
          ) : (
            confirmedBookings.map((b, i) => (
              <View key={b.id} testID={`booking-card-${i}`} style={styles.bookingCard}>
                <View style={styles.bookingInfo}>
                  <Text style={styles.bookingTitle}>{b.class_title || 'Class'}</Text>
                  <View style={styles.bookingMeta}>
                    <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.bookingMetaText}>{b.date}</Text>
                    <Ionicons name="time-outline" size={14} color={COLORS.textMuted} />
                    <Text style={styles.bookingMetaText}>{b.start_time} - {b.end_time}</Text>
                  </View>
                  <View style={styles.statusBadge}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>Confirmed</Text>
                  </View>
                </View>
                <TouchableOpacity testID={`cancel-booking-${i}`} style={styles.cancelBtn} onPress={() => cancelBooking(b.id)}>
                  <Ionicons name="close-circle-outline" size={22} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ))
          )
        ) : (
          schedules.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No sessions on this date</Text>
            </View>
          ) : (
            schedules.map((s, i) => {
              const isBooked = bookings.some(b => b.schedule_id === s.id && b.status === 'confirmed');
              const isFull = s.booked_count >= s.max_capacity;
              return (
                <View key={s.id} testID={`schedule-card-${i}`} style={styles.scheduleCard}>
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeText}>{s.start_time}</Text>
                    <Text style={styles.timeSeparator}>|</Text>
                    <Text style={styles.timeTextEnd}>{s.end_time}</Text>
                  </View>
                  <View style={styles.scheduleInfo}>
                    <Text style={styles.scheduleTitle}>{s.class_title || 'Class'}</Text>
                    <Text style={styles.scheduleMeta}>{s.class_category} · {s.class_duration}min · {s.class_difficulty}</Text>
                    <Text style={styles.scheduleSpots}>{s.max_capacity - s.booked_count} spots left</Text>
                  </View>
                  <TouchableOpacity
                    testID={`book-btn-${i}`}
                    style={[styles.bookBtn, (isBooked || isFull) && styles.bookBtnDisabled]}
                    onPress={() => !isBooked && !isFull && bookSession(s.id)}
                    disabled={isBooked || isFull}
                  >
                    <Text style={[styles.bookBtnText, (isBooked || isFull) && styles.bookBtnTextDisabled]}>
                      {isBooked ? 'Booked' : isFull ? 'Full' : 'Book'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline },
  tabs: { flexDirection: 'row', marginTop: SPACING.md, paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: COLORS.background },
  dateScroll: { maxHeight: 80, marginTop: SPACING.md },
  dateContent: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  dateChip: { width: 56, height: 68, borderRadius: 16, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dateChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dateDay: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500' },
  dateDayActive: { color: COLORS.background },
  dateNum: { fontSize: 20, fontWeight: '300', color: COLORS.textHeadline },
  dateNumActive: { color: COLORS.background },
  list: { flex: 1, marginTop: SPACING.md, paddingHorizontal: SPACING.lg },
  emptyBox: { paddingVertical: SPACING.xxl, alignItems: 'center', gap: SPACING.md },
  emptyText: { color: COLORS.textMuted, fontSize: 16 },
  emptyBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 9999, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle },
  emptyBtnText: { color: COLORS.primary, fontSize: 14 },
  bookingCard: { flexDirection: 'row', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, marginBottom: SPACING.md, alignItems: 'center' },
  bookingInfo: { flex: 1, gap: 6 },
  bookingTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  bookingMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bookingMetaText: { fontSize: 13, color: COLORS.textMuted },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success },
  statusText: { fontSize: 12, color: COLORS.success },
  cancelBtn: { padding: SPACING.sm },
  scheduleCard: { flexDirection: 'row', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, marginBottom: SPACING.md, alignItems: 'center', gap: SPACING.md },
  timeColumn: { alignItems: 'center', width: 50 },
  timeText: { fontSize: 15, fontWeight: '500', color: COLORS.textHeadline },
  timeSeparator: { fontSize: 10, color: COLORS.textMuted },
  timeTextEnd: { fontSize: 13, color: COLORS.textMuted },
  scheduleInfo: { flex: 1, gap: 2 },
  scheduleTitle: { fontSize: 15, fontWeight: '500', color: COLORS.textHeadline },
  scheduleMeta: { fontSize: 12, color: COLORS.textMuted },
  scheduleSpots: { fontSize: 12, color: COLORS.primaryMuted },
  bookBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, backgroundColor: COLORS.primary },
  bookBtnDisabled: { backgroundColor: COLORS.surface2 },
  bookBtnText: { color: COLORS.background, fontSize: 13, fontWeight: '600' },
  bookBtnTextDisabled: { color: COLORS.textMuted },
});
