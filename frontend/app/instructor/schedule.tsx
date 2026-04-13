import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function InstructorSchedule() {
  const router = useRouter();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Schedule form
  const [selectedClass, setSelectedClass] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [capacity, setCapacity] = useState('20');

  // Live class form
  const [showLiveForm, setShowLiveForm] = useState(false);
  const [liveClass, setLiveClass] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [liveDate, setLiveDate] = useState('');
  const [liveDesc, setLiveDesc] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/instructor/classes');
        setClasses(data);
        if (data.length > 0) {
          setSelectedClass(data[0].id);
          setLiveClass(data[0].id);
        }
      } catch {}
      setLoading(false);
    };
    fetch();
  }, []);

  const createSchedule = async () => {
    if (!selectedClass || !date || !startTime || !endTime) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/schedules', {
        class_id: selectedClass,
        date,
        start_time: startTime,
        end_time: endTime,
        max_capacity: parseInt(capacity) || 20,
      });
      Alert.alert('Success', 'Schedule created successfully!');
      setDate('');
      setStartTime('');
      setEndTime('');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to create schedule');
    } finally {
      setSubmitting(false);
    }
  };

  const createLiveSession = async () => {
    if (!liveClass || !youtubeUrl || !liveDate) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/live-classes', {
        class_id: liveClass,
        youtube_url: youtubeUrl,
        scheduled_at: new Date(liveDate).toISOString(),
        description: liveDesc,
      });
      Alert.alert('Success', 'Live class scheduled!');
      setYoutubeUrl('');
      setLiveDate('');
      setLiveDesc('');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to schedule live class');
    } finally {
      setSubmitting(false);
    }
  };

  // Generate date options for next 14 days
  const dateOptions = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d.toISOString().split('T')[0];
  });

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity testID="schedule-back" onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Create Schedule</Text>
        </View>

        {/* Toggle buttons */}
        <View style={styles.toggleRow}>
          <TouchableOpacity testID="toggle-schedule" style={[styles.toggleBtn, !showLiveForm && styles.toggleBtnActive]} onPress={() => setShowLiveForm(false)}>
            <Ionicons name="calendar-outline" size={16} color={!showLiveForm ? COLORS.background : COLORS.textMuted} />
            <Text style={[styles.toggleText, !showLiveForm && styles.toggleTextActive]}>Schedule</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="toggle-live" style={[styles.toggleBtn, showLiveForm && styles.toggleBtnActive]} onPress={() => setShowLiveForm(true)}>
            <Ionicons name="videocam-outline" size={16} color={showLiveForm ? COLORS.background : COLORS.textMuted} />
            <Text style={[styles.toggleText, showLiveForm && styles.toggleTextActive]}>Live Class</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.form} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {!showLiveForm ? (
            <>
              {/* Class selector */}
              <Text style={styles.label}>Select Class</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classScroll}>
                {classes.map((cls) => (
                  <TouchableOpacity
                    key={cls.id}
                    testID={`select-class-${cls.id}`}
                    style={[styles.classChip, selectedClass === cls.id && styles.classChipActive]}
                    onPress={() => setSelectedClass(cls.id)}
                  >
                    <Text style={[styles.classChipText, selectedClass === cls.id && styles.classChipTextActive]}>{cls.title}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Date selector */}
              <Text style={styles.label}>Date</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
                {dateOptions.map((d) => (
                  <TouchableOpacity
                    key={d}
                    testID={`date-opt-${d}`}
                    style={[styles.dateChip, date === d && styles.dateChipActive]}
                    onPress={() => setDate(d)}
                  >
                    <Text style={[styles.dateChipText, date === d && styles.dateChipTextActive]}>
                      {new Date(d + 'T00:00').toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Time inputs */}
              <View style={styles.timeRow}>
                <View style={styles.timeCol}>
                  <Text style={styles.label}>Start Time</Text>
                  <TextInput testID="start-time-input" style={styles.input} value={startTime} onChangeText={setStartTime} placeholder="09:00" placeholderTextColor={COLORS.textMuted} />
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.label}>End Time</Text>
                  <TextInput testID="end-time-input" style={styles.input} value={endTime} onChangeText={setEndTime} placeholder="10:00" placeholderTextColor={COLORS.textMuted} />
                </View>
              </View>

              {/* Capacity */}
              <Text style={styles.label}>Max Capacity</Text>
              <TextInput testID="capacity-input" style={styles.input} value={capacity} onChangeText={setCapacity} placeholder="20" placeholderTextColor={COLORS.textMuted} keyboardType="number-pad" />

              <TouchableOpacity testID="create-schedule-btn" style={[styles.submitBtn, submitting && styles.submitBtnDisabled]} onPress={createSchedule} disabled={submitting}>
                {submitting ? <ActivityIndicator color={COLORS.background} /> : <Text style={styles.submitText}>Create Schedule</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Live Class Form */}
              <Text style={styles.label}>Select Class</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classScroll}>
                {classes.map((cls) => (
                  <TouchableOpacity
                    key={cls.id}
                    style={[styles.classChip, liveClass === cls.id && styles.classChipActive]}
                    onPress={() => setLiveClass(cls.id)}
                  >
                    <Text style={[styles.classChipText, liveClass === cls.id && styles.classChipTextActive]}>{cls.title}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>YouTube Live URL *</Text>
              <TextInput testID="youtube-url-input" style={styles.input} value={youtubeUrl} onChangeText={setYoutubeUrl} placeholder="https://youtube.com/watch?v=..." placeholderTextColor={COLORS.textMuted} autoCapitalize="none" />

              <Text style={styles.label}>Scheduled Date & Time *</Text>
              <TextInput testID="live-date-input" style={styles.input} value={liveDate} onChangeText={setLiveDate} placeholder="2026-04-15T10:00" placeholderTextColor={COLORS.textMuted} />

              <Text style={styles.label}>Description (optional)</Text>
              <TextInput testID="live-desc-input" style={[styles.input, { height: 80, textAlignVertical: 'top' }]} value={liveDesc} onChangeText={setLiveDesc} placeholder="Class description..." placeholderTextColor={COLORS.textMuted} multiline />

              <TouchableOpacity testID="create-live-btn" style={[styles.submitBtn, submitting && styles.submitBtnDisabled]} onPress={createLiveSession} disabled={submitting}>
                {submitting ? <ActivityIndicator color={COLORS.background} /> : <Text style={styles.submitText}>Schedule Live Class</Text>}
              </TouchableOpacity>
            </>
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline },
  toggleRow: { flexDirection: 'row', paddingHorizontal: SPACING.lg, marginTop: SPACING.md, gap: SPACING.sm },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle },
  toggleBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleText: { fontSize: 14, color: COLORS.textMuted, fontWeight: '500' },
  toggleTextActive: { color: COLORS.background },
  form: { flex: 1, paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },
  label: { fontSize: 14, fontWeight: '500', color: COLORS.textBody, marginBottom: SPACING.sm, marginTop: SPACING.md },
  classScroll: { maxHeight: 44 },
  classChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 9999, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, marginRight: SPACING.sm },
  classChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  classChipText: { fontSize: 13, color: COLORS.textMuted },
  classChipTextActive: { color: COLORS.background },
  dateScroll: { maxHeight: 44 },
  dateChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9999, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, marginRight: SPACING.sm },
  dateChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dateChipText: { fontSize: 12, color: COLORS.textMuted },
  dateChipTextActive: { color: COLORS.background },
  timeRow: { flexDirection: 'row', gap: SPACING.md },
  timeCol: { flex: 1 },
  input: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 12, paddingHorizontal: SPACING.md, paddingVertical: 14, color: COLORS.textHeadline, fontSize: 15 },
  submitBtn: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 9999, alignItems: 'center', marginTop: SPACING.xl },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { color: COLORS.background, fontSize: 16, fontWeight: '600' },
});
