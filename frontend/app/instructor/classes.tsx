import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function InstructorClasses() {
  const router = useRouter();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/instructor/classes');
        setClasses(data);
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
        <Text style={styles.title}>My Classes</Text>
      </View>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {classes.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No classes yet</Text>
          </View>
        ) : (
          classes.map((cls, i) => (
            <View key={cls.id} testID={`instructor-class-${i}`} style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{cls.title}</Text>
                <Text style={styles.cardMeta}>{cls.category} · {cls.duration}min · {cls.difficulty}</Text>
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
  card: { backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, marginBottom: SPACING.md },
  cardInfo: { gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  cardMeta: { fontSize: 13, color: COLORS.textMuted },
});
