import React, { useState, useCallback, useEffect } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity,
  Text, RefreshControl, ActivityIndicator, SafeAreaView,
} from 'react-native';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { chatsApi } from '../../services/api/chats';
import { Chat } from '../../types';
import ChatListItem from '../../components/chat/ChatListItem';
import SearchModal from '../../components/chat/SearchModal';
import { MainStackParamList } from '../../navigation/MainStack';
import { useAuthStore } from '../../store/authStore';
import { localDb } from '../../services/localDb';
import { colors } from '../../constants/theme';

const PAGE_SIZE = 20;

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'ChatsList'>;
};

export default function ChatsListScreen({ navigation }: Props) {
  const [searchVisible, setSearchVisible] = useState(false);
  const [localChats, setLocalChats] = useState<Chat[]>([]);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // 1. При монтировании сразу показываем кэш из БД
  useEffect(() => {
    const cached = localDb.getChats();
    if (cached.length > 0) {
      setLocalChats(cached);
    }
  }, []);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ['chats'],
    queryFn: ({ pageParam = 0 }) => chatsApi.getChats(pageParam, PAGE_SIZE),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    initialPageParam: 0,
  });

  // 2. Когда данные с сервера пришли — сохраняем в БД
  useEffect(() => {
    if (data) {
      const allChats = data.pages.flat();
      try {
        localDb.saveChats(allChats);
      } catch (e) {
        console.warn('[ChatsListScreen] Ошибка сохранения в БД:', e);
      }
    }
  }, [data]);

  // Итоговый список: серверные данные или кэш из БД
  const serverChats: Chat[] = data?.pages.flat() ?? [];
  const displayChats: Chat[] = serverChats.length > 0 ? serverChats : localChats;

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleChatPress = useCallback((chat: Chat) => {
    const title =
      chat.type === 'dialog'
        ? chat.members?.find((m) => m.id !== user?.id)?.name ?? 'Чат'
        : chat.name ?? 'Группа';
    navigation.navigate('Chat', { chatId: chat.id, title });
  }, [navigation, user?.id]);

  const handleChatCreated = useCallback((chat: Chat) => {
    queryClient.setQueryData(['chats'], (old: any) => {
      if (!old) return old;
      const firstPage: Chat[] = [chat, ...(old.pages[0] ?? [])];
      return { ...old, pages: [firstPage, ...old.pages.slice(1)] };
    });
    // Сохраняем новый чат в БД
    try {
      localDb.saveChats([chat]);
    } catch (e) {
      console.warn('[ChatsListScreen] Ошибка сохранения нового чата:', e);
    }
    handleChatPress(chat);
  }, [queryClient, handleChatPress]);

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return <ActivityIndicator style={{ paddingVertical: 16 }} color="#4a90e2" />;
  };

  const renderSeparator = () => <View style={styles.separator} />;

  // Показываем спиннер только если нет ни серверных, ни локальных данных
  if (isLoading && localChats.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4a90e2" />
      </View>
    );
  }

  if (isError && displayChats.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Ошибка загрузки чатов</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryText}>Попробовать снова</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Баннер офлайн режима */}
      {isError && displayChats.length > 0 && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>📵 Офлайн — показаны кэшированные данные</Text>
        </View>
      )}

      <FlatList
        data={displayChats}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ChatListItem chat={item} onPress={() => handleChatPress(item)} />
        )}
        ItemSeparatorComponent={renderSeparator}
        ListFooterComponent={renderFooter}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor="#4a90e2"
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyTitle}>Нет чатов</Text>
            <Text style={styles.emptySubtitle}>
              Нажмите «✏️» чтобы начать переписку
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setSearchVisible(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>✏️</Text>
      </TouchableOpacity>

      <SearchModal
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        onChatCreated={handleChatCreated}
      />
    </SafeAreaView>
  );
}

// В существующем файле замени styles на:
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  offlineBanner: { backgroundColor: colors.warning, paddingVertical: 8, alignItems: 'center' },
  offlineText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: 80 },
  errorText: { fontSize: 16, color: colors.error, marginBottom: 12 },
  retryBtn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 100 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  emptySubtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 40 },
  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 8,
  },
  fabIcon: { fontSize: 22 },
});