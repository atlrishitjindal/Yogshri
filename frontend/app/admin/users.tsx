import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

export default function AdminUsers() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const approveUser = async (userId: string) => {
    try {
      await api.put(`/admin/users/${userId}/approve`);
      Alert.alert('Approved', 'User has been approved.');
      fetchUsers();
    } catch {}
  };

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity testID="admin-back" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Manage Users</Text>
      </View>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {users.map((u, i) => (
          <View key={u.id} testID={`admin-user-${i}`} style={styles.userCard}>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{u.name}</Text>
              <Text style={styles.userEmail}>{u.email}</Text>
              <View style={styles.roleRow}>
                <View style={[styles.roleBadge, u.role === 'admin' && styles.adminBadge]}>
                  <Text style={styles.roleText}>{u.role?.toUpperCase()}</Text>
                </View>
                {u.approved === false && (
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingText}>PENDING</Text>
                  </View>
                )}
              </View>
            </View>
            {u.approved === false && (
              <TouchableOpacity testID={`approve-${i}`} style={styles.approveBtn} onPress={() => approveUser(u.id)}>
                <Text style={styles.approveBtnText}>Approve</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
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
  userCard: { flexDirection: 'row', backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 16, padding: SPACING.md, marginBottom: SPACING.md, alignItems: 'center' },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontSize: 16, fontWeight: '500', color: COLORS.textHeadline },
  userEmail: { fontSize: 13, color: COLORS.textMuted },
  roleRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: 4 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, backgroundColor: COLORS.surface2 },
  adminBadge: { backgroundColor: 'rgba(226,232,240,0.15)' },
  roleText: { fontSize: 10, color: COLORS.primaryMuted, fontWeight: '700', letterSpacing: 1 },
  pendingBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, backgroundColor: 'rgba(245,158,11,0.15)' },
  pendingText: { fontSize: 10, color: COLORS.warning, fontWeight: '700', letterSpacing: 1 },
  approveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, backgroundColor: COLORS.success },
  approveBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
