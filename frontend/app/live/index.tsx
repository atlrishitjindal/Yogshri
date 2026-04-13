import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Dimensions, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

const { width } = Dimensions.get('window');

export default function LiveClasses() {
  const router = useRouter();
  const [lives, setLives] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLives = async () => {
    try {
      const { data } = await api.get('/live-classes');
      setLives(data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchLives(); }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return '#EF4444';
      case 'scheduled': return COLORS.success;
      case 'ended': return COLORS.textMuted;
      default: return COLORS.primaryMuted;
    }
  };

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity testID="live-back" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Live Classes</Text>
      </View>

      <ScrollView
        style={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchLives(); }} tintColor={COLORS.primary} />}
      >
        {lives.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="videocam-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No live classes scheduled</Text>
          </View>
        ) : (
          lives.map((live, i) => (
            <TouchableOpacity
              key={live.id}
              testID={`live-card-${i}`}
              style={styles.liveCard}
              activeOpacity={0.8}
              onPress={() => router.push(`/live/${live.id}` as any)}
            >
              <Image source={{ uri: live.class_image || 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=600' }} style={styles.cardImage} />
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={styles.cardOverlay}>
                <View style={styles.cardTop}>
                  <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(live.status)}20`, borderColor: getStatusColor(live.status) }]}>
                    {live.status === 'live' && <View style={[styles.liveDot, { backgroundColor: getStatusColor(live.status) }]} />}
                    <Text style={[styles.statusText, { color: getStatusColor(live.status) }]}>
                      {live.status === 'live' ? 'LIVE NOW' : live.status === 'scheduled' ? 'UPCOMING' : 'ENDED'}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardBottom}>
                  <Text style={styles.cardTitle}>{live.class_title}</Text>
                  <Text style={styles.cardInstructor}>{live.instructor_name}</Text>
                  <View style={styles.cardMeta}>
                    <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
                    <Text style={styles.cardMetaText}>{formatDate(live.scheduled_at)}</Text>
                  </View>
                </View>
              </LinearGradient>
              {live.status === 'live' && (
                <View style={styles.joinOverlay}>
                  <Ionicons name="play-circle" size={48} color="rgba(255,255,255,0.9)" />
                </View>
              )}
            </TouchableOpacity>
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
  emptyBox: { paddingVertical: SPACING.xxl, alignItems: 'center', gap: SPACING.md },
  emptyText: { color: COLORS.textMuted, fontSize: 16 },
  liveCard: { width: '100%', height: 220, borderRadius: 20, overflow: 'hidden', marginBottom: SPACING.md },
  cardImage: { width: '100%', height: '100%' },
  cardOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between', padding: SPACING.md },
  cardTop: { flexDirection: 'row' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9999, borderWidth: 1 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  cardBottom: { gap: 4 },
  cardTitle: { fontSize: 20, fontWeight: '400', color: COLORS.textHeadline },
  cardInstructor: { fontSize: 14, color: COLORS.primaryMuted },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardMetaText: { fontSize: 12, color: COLORS.textMuted },
  joinOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
});
