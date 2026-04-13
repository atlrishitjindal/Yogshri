import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Alert, Dimensions, TextInput,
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
  const [reviews, setReviews] = useState<any[]>([]);
  const [averages, setAverages] = useState<any>({ overall: 0, difficulty_accuracy: 0, instructor_quality: 0, content_quality: 0 });
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({ overall: 5, difficulty: 5, instructor: 5, content: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [clsRes, schRes, revRes] = await Promise.all([
          api.get(`/classes/${id}`),
          api.get('/schedules', { params: { class_id: id } }),
          api.get(`/reviews/${id}`),
        ]);
        setCls(clsRes.data);
        setSchedules(schRes.data);
        setReviews(revRes.data.reviews || []);
        setAverages(revRes.data.averages || {});
        setTotalReviews(revRes.data.total || 0);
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

  const submitReview = async () => {
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        class_id: id,
        overall_rating: reviewData.overall,
        difficulty_accuracy: reviewData.difficulty,
        instructor_quality: reviewData.instructor,
        content_quality: reviewData.content,
        comment: reviewData.comment,
      });
      Alert.alert('Thank you!', 'Your review has been submitted.');
      setShowReviewForm(false);
      const { data } = await api.get(`/reviews/${id}`);
      setReviews(data.reviews || []);
      setAverages(data.averages || {});
      setTotalReviews(data.total || 0);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const StarRow = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <View style={styles.starRow}>
      <Text style={styles.starLabel}>{label}</Text>
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity key={star} onPress={() => onChange(star)}>
            <Ionicons name={star <= value ? 'star' : 'star-outline'} size={22} color={star <= value ? '#F59E0B' : COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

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

          {/* Reviews Section */}
          <View style={styles.reviewSection}>
            <View style={styles.reviewHeader}>
              <Text style={styles.descTitle}>Reviews {totalReviews > 0 ? `(${totalReviews})` : ''}</Text>
              <TouchableOpacity testID="write-review-btn" style={styles.writeReviewBtn} onPress={() => setShowReviewForm(!showReviewForm)}>
                <Text style={styles.writeReviewText}>{showReviewForm ? 'Cancel' : 'Write Review'}</Text>
              </TouchableOpacity>
            </View>

            {/* Average Ratings */}
            {totalReviews > 0 && (
              <View style={styles.avgBox}>
                <View style={styles.avgMain}>
                  <Text style={styles.avgNum}>{averages.overall}</Text>
                  <View style={styles.avgStars}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Ionicons key={s} name={s <= Math.round(averages.overall) ? 'star' : 'star-outline'} size={14} color="#F59E0B" />
                    ))}
                  </View>
                </View>
                <View style={styles.avgDetails}>
                  <Text style={styles.avgLabel}>Difficulty: {averages.difficulty_accuracy}/5</Text>
                  <Text style={styles.avgLabel}>Instructor: {averages.instructor_quality}/5</Text>
                  <Text style={styles.avgLabel}>Content: {averages.content_quality}/5</Text>
                </View>
              </View>
            )}

            {/* Review Form */}
            {showReviewForm && (
              <View style={styles.reviewForm}>
                <StarRow label="Overall" value={reviewData.overall} onChange={(v) => setReviewData(p => ({ ...p, overall: v }))} />
                <StarRow label="Difficulty Accuracy" value={reviewData.difficulty} onChange={(v) => setReviewData(p => ({ ...p, difficulty: v }))} />
                <StarRow label="Instructor Quality" value={reviewData.instructor} onChange={(v) => setReviewData(p => ({ ...p, instructor: v }))} />
                <StarRow label="Content Quality" value={reviewData.content} onChange={(v) => setReviewData(p => ({ ...p, content: v }))} />
                <TextInput
                  testID="review-comment"
                  style={styles.reviewInput}
                  value={reviewData.comment}
                  onChangeText={(t) => setReviewData(p => ({ ...p, comment: t }))}
                  placeholder="Share your experience..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                />
                <TouchableOpacity testID="submit-review-btn" style={styles.submitReviewBtn} onPress={submitReview} disabled={submittingReview}>
                  {submittingReview ? <ActivityIndicator color={COLORS.background} /> : <Text style={styles.submitReviewText}>Submit Review</Text>}
                </TouchableOpacity>
              </View>
            )}

            {/* Existing Reviews */}
            {reviews.slice(0, 5).map((rev, i) => (
              <View key={rev.id} testID={`review-${i}`} style={styles.reviewCard}>
                <View style={styles.reviewCardHeader}>
                  <Text style={styles.reviewUser}>{rev.user_name}</Text>
                  <View style={styles.reviewStars}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Ionicons key={s} name={s <= rev.overall_rating ? 'star' : 'star-outline'} size={12} color="#F59E0B" />
                    ))}
                  </View>
                </View>
                {rev.comment ? <Text style={styles.reviewComment}>{rev.comment}</Text> : null}
              </View>
            ))}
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
  reviewSection: { marginTop: SPACING.xl },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  writeReviewBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle },
  writeReviewText: { color: COLORS.primary, fontSize: 13, fontWeight: '500' },
  avgBox: { flexDirection: 'row', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, gap: SPACING.lg, marginBottom: SPACING.md },
  avgMain: { alignItems: 'center' },
  avgNum: { fontSize: 36, fontWeight: '200', color: COLORS.textHeadline },
  avgStars: { flexDirection: 'row', gap: 2, marginTop: 4 },
  avgDetails: { flex: 1, justifyContent: 'center', gap: 4 },
  avgLabel: { fontSize: 13, color: COLORS.textMuted },
  reviewForm: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, gap: SPACING.md, marginBottom: SPACING.md },
  starRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  starLabel: { fontSize: 14, color: COLORS.textBody },
  starsContainer: { flexDirection: 'row', gap: 4 },
  reviewInput: { backgroundColor: COLORS.surface2, borderRadius: 12, padding: SPACING.md, color: COLORS.textHeadline, fontSize: 14, minHeight: 60, textAlignVertical: 'top' },
  submitReviewBtn: { backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 9999, alignItems: 'center' },
  submitReviewText: { color: COLORS.background, fontSize: 14, fontWeight: '600' },
  reviewCard: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 12, padding: SPACING.md, marginBottom: SPACING.sm },
  reviewCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewUser: { fontSize: 14, fontWeight: '500', color: COLORS.textHeadline },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewComment: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, lineHeight: 20 },
});
