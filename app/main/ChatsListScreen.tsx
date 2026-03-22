// app/main/ChatsListScreen.tsx
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity,
  Text, RefreshControl, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { chatsApi } from '../../services/api/chats';
import { Chat } from '../../types';
import ChatListItem from '../../components/chat/ChatListItem';
import SearchModal from '../../components/chat/SearchModal';
import { MainStackParamList } from '../../navigation/MainStack';
import { useAuthStore } from '../../store/authStore';
import { localDb } from '../../services/localDb';
import { useColors } from '../../store/themeStore';
import { PlusIcon } from '../../components/common/Icons';
import { useChatPrefetch } from '../../hooks/usePrefetch';

const PAGE_SIZE = 20;

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Main'>;
  route: any;
};

export default function ChatsListScreen({ navigation }: Props) {
  const [searchVisible, setSearchVisible] = useState(false);
  const [localChats, setLocalChats] = useState<Chat[]>([]);
  const queryClientHook = useQueryClient();
  const { user } = useAuthStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { prefetch } = useChatPrefetch();

  useEffect(() => {
    const cached = localDb.getChats();
    if (cached.length > 0) setLocalChats(cached);
  }, []);

  const {
    data, fetchNextPage, hasNextPage,
    isFetchingNextPage, isLoading, isError,
    refetch, isRefetching,
  } = useInfiniteQuery({
    queryKey: ['chats'],
    queryFn: ({ pageParam = 0 }) => chatsApi.getChats(pageParam, PAGE_SIZE),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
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
    const title =
      chat.type === 'dialog'
        ? chat.members?.find((m) => m.id !== user?.id)?.name ?? 'Чат'
        : chat.name ?? 'Группа';
    navigation.navigate('Chat', { chatId: chat.id, title });
  }, [navigation, user?.id]);

  // Prefetch при наведении/прикосновении — до открытия чата
  const handleChatPressIn = useCallback((chat: Chat) => {
    prefetch(chat.id);
  }, [prefetch]);

  const handleChatCreated = useCallback((chat: Chat) => {
    queryClientHook.setQueryData(['chats'], (old: any) => {
      if (!old) return old;
      const firstPage: Chat[] = [chat, ...(old.pages[0] ?? [])];
      return { ...old, pages: [firstPage, ...old.pages.slice(1)] };
    });
    try { localDb.saveChats([chat]); } catch {}
    handleChatPress(chat);
  }, [queryClientHook, handleChatPress]);

  const headerTopPad = insets.top + 8;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border, paddingTop: headerTopPad }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Сообщения</Text>
        <TouchableOpacity
          style={[styles.newChatBtn, { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '40' }]}
          onPress={() => setSearchVisible(true)}
        >
          <PlusIcon size={20} color={colors.primary} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      {isError && displayChats.length > 0 && (
        <View style={[styles.offlineBanner, { backgroundColor: colors.warning }]}>
          <Text style={styles.offlineText}>Офлайн — кэшированные данные</Text>
        </View>
      )}

      {isLoading && localChats.length === 0 ? (
        <View style={[styles.centered, { backgroundColor: colors.bg }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError && displayChats.length === 0 ? (
        <View style={[styles.centered, { backgroundColor: colors.bg }]}>
          <Text style={[styles.errorText, { color: colors.error }]}>Ошибка загрузки</Text>
          <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.primary }]} onPress={() => refetch()}>
            <Text style={styles.retryText}>Повторить</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayChats}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ChatListItem
              chat={item}
              onPress={() => handleChatPress(item)}
              onPressIn={() => handleChatPressIn(item)}
            />
          )}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.separator, marginLeft: 80 }]} />
          )}
          ListFooterComponent={
            isFetchingNextPage
              ? <ActivityIndicator style={{ paddingVertical: 16 }} color={colors.primary} />
              : null
          }
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={[styles.emptyIconWrap, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <PlusIcon size={32} color={colors.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Нет чатов</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
                Нажмите + чтобы начать переписку
              </Text>
            </View>
          }
        />
      )}

      <SearchModal
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        onChatCreated={handleChatCreated}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  newChatBtn: {
    width: 40, height: 40, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  offlineBanner: { paddingVertical: 7, alignItems: 'center' },
  offlineText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  separator: { height: StyleSheet.hairlineWidth },
  errorText: { fontSize: 16, marginBottom: 12 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIconWrap: {
    width: 80, height: 80, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 4,
  },
  emptyTitle: { fontSize: 19, fontWeight: '700' },
  emptySubtitle: { fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
});