import React, { useState, useCallback, useEffect } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity,
  Text, RefreshControl, ActivityIndicator, SafeAreaView,
  Animated,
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
import { colors, radius } from '../../constants/theme';
import { EditIcon, MessageIcon, WifiOffIcon } from '../../components/common/Icons';

const PAGE_SIZE = 20;

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'ChatsList'>;
};

export default function ChatsListScreen({ navigation }: Props) {
  const [searchVisible, setSearchVisible] = useState(false);
  const [localChats, setLocalChats] = useState<Chat[]>([]);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  useEffect(() => {
    const cached = localDb.getChats();
    if (cached.length > 0) setLocalChats(cached);
  }, []);

  const {
    data, fetchNextPage, hasNextPage, isFetchingNextPage,
    isLoading, isError, refetch, isRefetching,
  } = useInfiniteQuery({
    queryKey: ['chats'],
    queryFn: ({ pageParam = 0 }) => chatsApi.getChats(pageParam, PAGE_SIZE),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE,
    initialPageParam: 0,
  });

  useEffect(() => {
    if (data) {
      const allChats = data.pages.flat();
      try { localDb.saveChats(allChats); } catch {}
    }
  }, [data]);

  const serverChats: Chat[] = data?.pages.flat() ?? [];
  const displayChats: Chat[] = serverChats.length > 0 ? serverChats : localChats;

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleChatPress = useCallback((chat: Chat) => {
    const title = chat.type === 'dialog'
      ? chat.members?.find((m) => m.id !== user?.id)?.name ?? 'Чат'
      : chat.name ?? 'Группа';
    navigation.navigate('Chat', { chatId: chat.id, title });
  }, [navigation, user?.id]);

  const handleChatCreated = useCallback((chat: Chat) => {
    queryClient.setQueryData(['chats'], (old: any) => {
      if (!old) return old;
      return { ...old, pages: [[chat, ...(old.pages[0] ?? [])], ...old.pages.slice(1)] };
    });
    try { localDb.saveChats([chat]); } catch {}
    handleChatPress(chat);
  }, [queryClient, handleChatPress]);

  if (isLoading && localChats.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError && displayChats.length === 0) {
    return (
      <View style={styles.centered}>
        <WifiOffIcon size={40} color={colors.error} />
        <Text style={styles.errorText}>Ошибка загрузки чатов</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryText}>Попробовать снова</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Offline banner */}
      {isError && displayChats.length > 0 && (
        <View style={styles.offlineBanner}>
          <WifiOffIcon size={14} color="#fff" />
          <Text style={styles.offlineText}>Офлайн — кэшированные данные</Text>
        </View>
      )}

      <FlatList
        data={displayChats}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ChatListItem chat={item} onPress={() => handleChatPress(item)} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={
          isFetchingNextPage
            ? <ActivityIndicator style={{ paddingVertical: 16 }} color={colors.primary} />
            : null
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconWrap}>
              <MessageIcon size={40} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>Нет чатов</Text>
            <Text style={styles.emptySubtitle}>
              Нажмите кнопку ниже чтобы начать переписку
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setSearchVisible(true)}
        activeOpacity={0.85}
      >
        <EditIcon size={22} color="#fff" strokeWidth={2.2} />
      </TouchableOpacity>

      <SearchModal
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        onChatCreated={handleChatCreated}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  centered: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.bg, gap: 12,
  },
  offlineBanner: {
    backgroundColor: colors.warning,
    paddingVertical: 8, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  offlineText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginLeft: 80,
  },
  errorText: { fontSize: 16, color: colors.error },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 100, paddingHorizontal: 40, gap: 10 },
  emptyIconWrap: {
    width: 88, height: 88, borderRadius: 24,
    backgroundColor: colors.bgCard,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1, borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 20, fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14, color: colors.textMuted,
    textAlign: 'center', lineHeight: 20,
  },
  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 12, elevation: 8,
  },
});