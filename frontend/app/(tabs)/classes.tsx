import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  TextInput, ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - SPACING.lg * 2 - SPACING.md) / 2;

export default function Classes() {
  const router = useRouter();
  const [classes, setClasses] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchClasses = async () => {
    try {
      const params: any = {};
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (search) params.search = search;
      const { data } = await api.get('/classes', { params });
      setClasses(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data);
    } catch {}
  };

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchClasses(); }, [selectedCategory, search]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Classes</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            testID="class-search-input"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search classes..."
            placeholderTextColor={COLORS.textMuted}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll} contentContainerStyle={styles.categoryContent}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            testID={`filter-${cat.toLowerCase()}`}
            style={[styles.categoryPill, selectedCategory === cat && styles.categoryPillActive]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text style={[styles.categoryPillText, selectedCategory === cat && styles.categoryPillTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchClasses(); }} tintColor={COLORS.primary} />}
          contentContainerStyle={styles.grid}
        >
          {classes.map((cls, i) => (
            <TouchableOpacity
              key={cls.id}
              testID={`class-item-${i}`}
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => router.push(`/class/${cls.id}`)}
            >
              <Image source={{ uri: cls.image_url || 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=400' }} style={styles.cardImage} />
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.cardOverlay}>
                <Text style={styles.cardCategory}>{cls.category}</Text>
                <Text style={styles.cardTitle} numberOfLines={2}>{cls.title}</Text>
                <View style={styles.cardMeta}>
                  <Text style={styles.cardMetaText}>{cls.duration}m</Text>
                  <View style={styles.dot} />
                  <Text style={styles.cardMetaText}>{cls.difficulty}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
          {classes.length === 0 && (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No classes found</Text>
            </View>
          )}
          <View style={{ height: 20 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.textHeadline },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 12, paddingHorizontal: SPACING.md, marginTop: SPACING.md, gap: SPACING.sm },
  searchInput: { flex: 1, paddingVertical: 12, color: COLORS.textHeadline, fontSize: 15 },
  categoryScroll: { maxHeight: 50, marginTop: SPACING.md },
  categoryContent: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  categoryPill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle },
  categoryPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  categoryPillText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '500' },
  categoryPillTextActive: { color: COLORS.background },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { flex: 1, marginTop: SPACING.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.lg, gap: SPACING.md },
  card: { width: CARD_WIDTH, height: CARD_WIDTH * 1.3, borderRadius: 16, overflow: 'hidden' },
  cardImage: { width: '100%', height: '100%' },
  cardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '55%', justifyContent: 'flex-end', padding: 12 },
  cardCategory: { fontSize: 9, color: COLORS.primaryMuted, letterSpacing: 2, fontWeight: '700' },
  cardTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textHeadline, marginTop: 2 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  cardMetaText: { fontSize: 11, color: COLORS.textMuted },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.textMuted },
  emptyBox: { width: '100%', paddingVertical: SPACING.xxl, alignItems: 'center', gap: SPACING.md },
  emptyText: { color: COLORS.textMuted, fontSize: 16 },
});
