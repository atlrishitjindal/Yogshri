import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  Dimensions, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

const { width } = Dimensions.get('window');

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const { data } = await api.get('/classes');
      setClasses(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'Yogi'}</Text>
          </View>
          <TouchableOpacity testID="home-profile-btn" onPress={() => router.push('/(tabs)/profile')}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={COLORS.primaryMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Hero Banner */}
        <TouchableOpacity testID="hero-banner" style={styles.heroBanner} activeOpacity={0.9} onPress={() => router.push('/(tabs)/classes')}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=800' }} style={styles.heroImage} />
          <LinearGradient colors={['transparent', 'rgba(5,5,5,0.8)']} style={styles.heroOverlay}>
            <View style={styles.heroContent}>
              <Text style={styles.heroOverline}>FEATURED CLASS</Text>
              <Text style={styles.heroTitle}>Morning Vinyasa Flow</Text>
              <Text style={styles.heroSubtitle}>60 min · Intermediate · Maya Chen</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          {[
            { icon: 'grid-outline' as const, label: 'Browse', onPress: () => router.push('/(tabs)/classes') },
            { icon: 'calendar-outline' as const, label: 'Book', onPress: () => router.push('/(tabs)/bookings') },
            { icon: 'chatbubble-outline' as const, label: 'AI Coach', onPress: () => router.push('/(tabs)/coach') },
            { icon: 'star-outline' as const, label: 'Plans', onPress: () => router.push('/(tabs)/profile') },
          ].map((action, i) => (
            <TouchableOpacity key={i} testID={`quick-action-${action.label.toLowerCase()}`} style={styles.quickActionBtn} onPress={action.onPress}>
              <View style={styles.quickActionIcon}>
                <Ionicons name={action.icon} size={22} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Popular Classes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Classes</Text>
            <TouchableOpacity testID="see-all-classes" onPress={() => router.push('/(tabs)/classes')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.classScroll}>
            {classes.slice(0, 4).map((cls, i) => (
              <TouchableOpacity
                key={cls.id}
                testID={`class-card-${i}`}
                style={styles.classCard}
                activeOpacity={0.8}
                onPress={() => router.push(`/class/${cls.id}`)}
              >
                <Image source={{ uri: cls.image_url || 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=400' }} style={styles.classImage} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={styles.classGradient}>
                  <Text style={styles.classCategory}>{cls.category}</Text>
                  <Text style={styles.classTitle}>{cls.title}</Text>
                  <Text style={styles.classMeta}>{cls.duration} min · {cls.difficulty}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explore Categories</Text>
          <View style={styles.categoryGrid}>
            {['Vinyasa', 'Hatha', 'Meditation', 'Power', 'Yin', 'Flexibility'].map((cat) => (
              <TouchableOpacity
                key={cat}
                testID={`category-${cat.toLowerCase()}`}
                style={styles.categoryChip}
                onPress={() => router.push('/(tabs)/classes')}
              >
                <Text style={styles.categoryText}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  greeting: { fontSize: 14, color: COLORS.textMuted },
  userName: { fontSize: 24, fontWeight: '300', color: COLORS.textHeadline, marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  heroBanner: { marginTop: SPACING.lg, marginHorizontal: SPACING.lg, borderRadius: 20, overflow: 'hidden', height: 220 },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%', justifyContent: 'flex-end', padding: SPACING.lg },
  heroContent: {},
  heroOverline: { fontSize: 10, color: COLORS.primaryMuted, letterSpacing: 3, fontWeight: '700' },
  heroTitle: { fontSize: 22, fontWeight: '300', color: COLORS.textHeadline, marginTop: 4 },
  heroSubtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, marginTop: SPACING.xl },
  quickActionBtn: { alignItems: 'center', gap: 8 },
  quickActionIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { fontSize: 12, color: COLORS.textMuted },
  section: { marginTop: SPACING.xl, paddingHorizontal: SPACING.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitle: { fontSize: 20, fontWeight: '300', color: COLORS.textHeadline },
  seeAll: { fontSize: 14, color: COLORS.primaryMuted },
  classScroll: { gap: 16 },
  classCard: { width: width * 0.6, height: 200, borderRadius: 16, overflow: 'hidden' },
  classImage: { width: '100%', height: '100%' },
  classGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', justifyContent: 'flex-end', padding: 14 },
  classCategory: { fontSize: 10, color: COLORS.primaryMuted, letterSpacing: 2, fontWeight: '700' },
  classTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline, marginTop: 2 },
  classMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.sm },
  categoryChip: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 9999, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle },
  categoryText: { color: COLORS.textBody, fontSize: 14 },
});
