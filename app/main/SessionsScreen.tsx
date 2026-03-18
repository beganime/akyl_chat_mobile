import React from 'react';
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, SafeAreaView, TouchableOpacity,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../services/api/client';
import { colors } from '../../constants/theme';

interface Device {
  id: string;
  device_name: string;
  push_token: string;
  ip_address?: string;
  location?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function SessionsScreen() {
  const { data: devices, isLoading, refetch, isError } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await apiClient.get<Device[]>('/devices/');
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Не удалось загрузить сеансы</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryText}>Повторить</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={devices ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardLeft}>
              <View style={[
                styles.activeIndicator,
                { backgroundColor: item.is_active ? colors.success : colors.textMuted }
              ]} />
              <View style={styles.deviceIconWrap}>
                <Text style={styles.deviceEmoji}>📱</Text>
              </View>
            </View>
            <View style={styles.info}>
              <Text style={styles.deviceName}>{item.device_name}</Text>
              {item.location && (
                <Text style={styles.location}>📍 {item.location}</Text>
              )}
              {item.ip_address && (
                <Text style={styles.ip}>🌐 {item.ip_address}</Text>
              )}
              <Text style={styles.date}>
                {new Date(item.created_at).toLocaleDateString('ru-RU', {
                  day: '2-digit', month: 'long', year: 'numeric',
                })}
              </Text>
            </View>
            {item.is_active && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Активен</Text>
              </View>
            )}
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📱</Text>
            <Text style={styles.emptyText}>Нет активных сеансов</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  centered: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  list: { padding: 16 },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  cardLeft: { alignItems: 'center', marginRight: 14 },
  activeIndicator: {
    width: 8, height: 8, borderRadius: 4,
    marginBottom: 6,
  },
  deviceIconWrap: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: colors.bgInput,
    alignItems: 'center', justifyContent: 'center',
  },
  deviceEmoji: { fontSize: 22 },
  info: { flex: 1 },
  deviceName: {
    fontSize: 16, fontWeight: '600',
    color: colors.textPrimary, marginBottom: 4,
  },
  location: { fontSize: 13, color: colors.textSecondary, marginBottom: 2 },
  ip: { fontSize: 12, color: colors.textMuted, marginBottom: 2 },
  date: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  activeBadge: {
    backgroundColor: 'rgba(46,204,113,0.15)',
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: colors.success,
  },
  activeBadgeText: { color: colors.success, fontSize: 12, fontWeight: '600' },
  errorText: { color: colors.error, fontSize: 16, marginBottom: 12 },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: colors.textMuted, fontSize: 16 },
});