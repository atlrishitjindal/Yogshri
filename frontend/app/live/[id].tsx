import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

const { width } = Dimensions.get('window');

export default function LivePlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [live, setLive] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get(`/live-classes/${id}`);
        setLive(data);
      } catch {}
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (!live) return (
    <SafeAreaView style={styles.safe}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
      </TouchableOpacity>
      <Text style={styles.errorText}>Live class not found</Text>
    </SafeAreaView>
  );

  const embedUrl = `https://www.youtube.com/embed/${live.youtube_video_id}?autoplay=1&rel=0&modestbranding=1`;

  return (
    <View style={styles.safe}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#000' }}>
        <View style={styles.header}>
          <TouchableOpacity testID="live-player-back" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textHeadline} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>{live.class_title}</Text>
            <Text style={styles.headerSub}>{live.instructor_name}</Text>
          </View>
          {live.status === 'live' && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          )}
        </View>
      </SafeAreaView>

      {/* YouTube Player */}
      <View style={styles.playerContainer}>
        <WebView
          source={{ uri: embedUrl }}
          style={styles.webview}
          allowsFullscreenVideo={true}
          javaScriptEnabled={true}
          mediaPlaybackRequiresUserAction={false}
        />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoSection}>
          <Text style={styles.classTitle}>{live.class_title}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Ionicons name="person-outline" size={14} color={COLORS.primaryMuted} />
              <Text style={styles.metaText}>{live.instructor_name}</Text>
            </View>
            <View style={[styles.statusChip, { borderColor: live.status === 'live' ? '#EF4444' : COLORS.success }]}>
              <Text style={[styles.statusText, { color: live.status === 'live' ? '#EF4444' : COLORS.success }]}>
                {live.status === 'live' ? 'LIVE NOW' : live.status === 'scheduled' ? 'UPCOMING' : 'ENDED'}
              </Text>
            </View>
          </View>
          <Text style={styles.description}>{live.description}</Text>
        </View>

        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>How to join</Text>
          <View style={styles.tipRow}>
            <View style={styles.tipNum}><Text style={styles.tipNumText}>1</Text></View>
            <Text style={styles.tipText}>Press play to start the YouTube live stream</Text>
          </View>
          <View style={styles.tipRow}>
            <View style={styles.tipNum}><Text style={styles.tipNumText}>2</Text></View>
            <Text style={styles.tipText}>Follow the instructor's guidance in real-time</Text>
          </View>
          <View style={styles.tipRow}>
            <View style={styles.tipNum}><Text style={styles.tipNumText}>3</Text></View>
            <Text style={styles.tipText}>Use the chat for questions during the session</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, gap: SPACING.sm, backgroundColor: '#000' },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  headerSub: { fontSize: 12, color: COLORS.textMuted },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9999, backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: '#EF4444' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  liveText: { fontSize: 11, fontWeight: '700', color: '#EF4444', letterSpacing: 1 },
  playerContainer: { width: width, height: width * 9 / 16, backgroundColor: '#000' },
  webview: { flex: 1, backgroundColor: '#000' },
  content: { flex: 1 },
  infoSection: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, gap: SPACING.sm },
  classTitle: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline },
  metaRow: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999, borderWidth: 1, borderColor: COLORS.borderSubtle },
  metaText: { fontSize: 13, color: COLORS.primaryMuted },
  statusChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9999, borderWidth: 1 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  description: { fontSize: 15, color: COLORS.textBody, lineHeight: 24, marginTop: SPACING.sm },
  tipsSection: { paddingHorizontal: SPACING.lg, marginTop: SPACING.xl, gap: SPACING.md },
  tipsTitle: { fontSize: 18, fontWeight: '400', color: COLORS.textHeadline },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  tipNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  tipNumText: { fontSize: 13, fontWeight: '600', color: COLORS.primaryMuted },
  tipText: { fontSize: 14, color: COLORS.textBody, flex: 1 },
});
