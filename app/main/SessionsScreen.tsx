import React from 'react';
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, SafeAreaView, TouchableOpacity,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../services/api/client';
import { colors, radius } from '../../constants/theme';
import { DeviceIcon, LocationIcon, GlobeIcon, CheckCircleIcon } from '../../components/common/Icons';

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
          <View style={[styles.card, item.is_active && styles.cardActive]}>
            <View style={styles.cardLeft}>
              <View style={[
                styles.deviceIconWrap,
                item.is_active && styles.deviceIconWrapActive,
              ]}>
                <DeviceIcon size={22} color={item.is_active ? colors.primary : colors.textMuted} />
              </View>
            </View>

            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.deviceName}>{item.device_name}</Text>
                {item.is_active && (
                  <View style={styles.activeBadge}>
                    <CheckCircleIcon size={12} color={colors.success} />
                    <Text style={styles.activeBadgeText}>Активен</Text>
                  </View>
                )}
              </View>

              {item.location && (
                <View style={styles.infoRow}>
                  <LocationIcon size={12} color={colors.textMuted} />
                  <Text style={styles.infoText}>{item.location}</Text>
                </View>
              )}

              {item.ip_address && (
                <View style={styles.infoRow}>
                  <GlobeIcon size={12} color={colors.textMuted} />
                  <Text style={styles.infoText}>{item.ip_address}</Text>
                </View>
              )}

              <Text style={styles.date}>
                {new Date(item.created_at).toLocaleDateString('ru-RU', {
                  day: '2-digit', month: 'long', year: 'numeric',
                })}
              </Text>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconWrap}>
              <DeviceIcon size={32} color={colors.textMuted} />
            </View>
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
    borderRadius: radius.lg, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start',
    borderWidth: 1, borderColor: colors.border,
  },
  cardActive: {
    borderColor: 'rgba(52, 217, 123, 0.25)',
    backgroundColor: 'rgba(52, 217, 123, 0.04)',
  },
  cardLeft: { marginRight: 14 },
  deviceIconWrap: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: colors.bgInput,
    alignItems: 'center', justifyContent: 'center',
  },
  deviceIconWrapActive: {
    backgroundColor: 'rgba(253,122,34,0.12)',
  },
  info: { flex: 1 },
  nameRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 6,
  },
  deviceName: {
    fontSize: 16, fontWeight: '600',
    color: colors.textPrimary, flex: 1,
  },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.successSubtle,
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(52,217,123,0.3)',
  },
  activeBadgeText: { color: colors.success, fontSize: 11, fontWeight: '600' },

  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 5, marginBottom: 3,
  },
  infoText: { fontSize: 12, color: colors.textMuted },
  date: { fontSize: 12, color: colors.textMuted, marginTop: 4 },

  errorText: { color: colors.error, fontSize: 16, marginBottom: 12 },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: colors.bgCard,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyText: { color: colors.textMuted, fontSize: 16 },
});