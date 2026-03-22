// app/main/SessionsScreen.tsx
import React from 'react';
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../services/api/client';
import { useColors } from '../../store/themeStore';
import { DeviceIcon, LocationIcon, GlobeIcon, CheckCircleIcon, ShieldIcon } from '../../components/common/Icons';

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
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const { data: devices, isLoading, refetch, isError } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await apiClient.get<Device[]>('/devices/');
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Не удалось загрузить</Text>
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          onPress={() => refetch()}
        >
          <Text style={styles.retryText}>Повторить</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={devices ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        renderItem={({ item }) => (
          <View style={[
            styles.card,
            {
              backgroundColor: item.is_active
                ? colors.successSubtle
                : colors.bgCard,
              borderColor: item.is_active
                ? colors.success + '40'
                : colors.border,
            },
          ]}>
            <View style={[
              styles.iconWrap,
              { backgroundColor: item.is_active ? colors.successSubtle : colors.bgInput },
            ]}>
              <DeviceIcon
                size={22}
                color={item.is_active ? colors.success : colors.textMuted}
              />
            </View>

            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={[styles.deviceName, { color: colors.textPrimary }]}>
                  {item.device_name || 'Устройство'}
                </Text>
                {item.is_active && (
                  <View style={[styles.activeBadge, { backgroundColor: colors.successSubtle, borderColor: colors.success + '50' }]}>
                    <CheckCircleIcon size={12} color={colors.success} />
                    <Text style={[styles.activeBadgeText, { color: colors.success }]}>Активен</Text>
                  </View>
                )}
              </View>

              {item.location && (
                <View style={styles.infoRow}>
                  <LocationIcon size={12} color={colors.textMuted} />
                  <Text style={[styles.infoText, { color: colors.textMuted }]}>{item.location}</Text>
                </View>
              )}
              {item.ip_address && (
                <View style={styles.infoRow}>
                  <GlobeIcon size={12} color={colors.textMuted} />
                  <Text style={[styles.infoText, { color: colors.textMuted }]}>{item.ip_address}</Text>
                </View>
              )}

              <Text style={[styles.date, { color: colors.textMuted }]}>
                {new Date(item.created_at).toLocaleDateString('ru-RU', {
                  day: '2-digit', month: 'long', year: 'numeric',
                })}
              </Text>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View style={[styles.headerCard, { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '30' }]}>
            <ShieldIcon size={20} color={colors.primary} />
            <Text style={[styles.headerText, { color: colors.textSecondary }]}>
              Управляйте устройствами где вы вошли в аккаунт
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <DeviceIcon size={32} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>Нет активных сеансов</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 0 },
  card: {
    borderRadius: 18, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start',
    borderWidth: 1, gap: 14,
  },
  iconWrap: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1 },
  nameRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 6,
  },
  deviceName: { fontSize: 15, fontWeight: '600', flex: 1 },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1,
  },
  activeBadgeText: { fontSize: 11, fontWeight: '600' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 3 },
  infoText: { fontSize: 12 },
  date: { fontSize: 12, marginTop: 4 },
  headerCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, padding: 14, marginBottom: 16, borderWidth: 1,
  },
  headerText: { flex: 1, fontSize: 13, lineHeight: 18 },
  errorText: { fontSize: 16, marginBottom: 12 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60, gap: 14 },
  emptyIcon: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  emptyText: { fontSize: 15 },
});