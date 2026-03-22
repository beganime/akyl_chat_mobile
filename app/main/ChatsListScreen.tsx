// app/main/ChatsListScreen.tsx
import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, FlatList, StyleSheet, TouchableOpacity,
  Text, RefreshControl, ActivityIndicator,
  Modal, Animated, Platform,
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
import { useChatPrefetch } from '../../hooks/usePrefetch';
import { PlusIcon, ChatIcon, UserIcon } from '../../components/common/Icons';
import Svg, { Path, Circle } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';
const PAGE_SIZE = 20;

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Main'>;
  route: any;
};

// ── Action sheet для выбора типа чата ────────────────────────────────────────
function NewChatSheet({
  visible, onClose, onNewDialog, onNewGroup,
}: {
  visible: boolean;
  onClose: () => void;
  onNewDialog: () => void;
  onNewGroup: () => void;
}) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(200)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: !IS_WEB }),
        Animated.spring(slideAnim, { toValue: 0, tension: 70, friction: 12, useNativeDriver: !IS_WEB }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: !IS_WEB }),
        Animated.timing(slideAnim, { toValue: 200, duration: 180, useNativeDriver: !IS_WEB }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.sheetOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[
        styles.sheet,
        {
          backgroundColor: colors.bgElevated,
          borderColor: colors.borderStrong,
          transform: [{ translateY: slideAnim }],
        },
      ]}>
        <View style={[styles.sheetHandle, { backgroundColor: colors.borderStrong }]} />
        <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Новый чат</Text>

        <TouchableOpacity
          style={[styles.sheetOption, { borderBottomColor: colors.separator }]}
          onPress={() => { onClose(); setTimeout(onNewDialog, 100); }}
        >
          <View style={[styles.sheetOptionIcon, { backgroundColor: colors.primarySubtle }]}>
            <UserIcon size={20} color={colors.primary} />
          </View>
          <View style={styles.sheetOptionTexts}>
            <Text style={[styles.sheetOptionLabel, { color: colors.textPrimary }]}>Личное сообщение</Text>
            <Text style={[styles.sheetOptionSub, { color: colors.textMuted }]}>Написать конкретному пользователю</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sheetOption}
          onPress={() => { onClose(); setTimeout(onNewGroup, 100); }}
        >
          <View style={[styles.sheetOptionIcon, { backgroundColor: colors.primarySubtle }]}>
            <ChatIcon size={20} color={colors.primary} />
          </View>
          <View style={styles.sheetOptionTexts}>
            <Text style={[styles.sheetOptionLabel, { color: colors.textPrimary }]}>Группа</Text>
            <Text style={[styles.sheetOptionSub, { color: colors.textMuted }]}>Создать групповой чат</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

export default function ChatsListScreen({ navigation }: Props) {
  const [searchVisible, setSearchVisible] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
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
        ? chat.members?.find(m => m.id !== user?.id)?.name ?? chat.name ?? 'Чат'
        : chat.name ?? 'Группа';
    navigation.navigate('Chat', { chatId: chat.id, title, avatarUrl: chat.avatar_url });
  }, [navigation, user?.id]);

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

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[
        styles.header,
        {
          backgroundColor: colors.headerBg,
          borderBottomColor: colors.border,
          paddingTop: insets.top + 8,
        },
      ]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Сообщения</Text>
        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '40' }]}
          onPress={() => setSheetVisible(true)}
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
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError && displayChats.length === 0 ? (
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.error }]}>Ошибка загрузки</Text>
          <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.primary }]} onPress={() => refetch()}>
            <Text style={styles.retryText}>Повторить</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayChats}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => (
            <ChatListItem
              chat={item}
              onPress={() => handleChatPress(item)}
              onPressIn={() => handleChatPressIn(item)}
            />
          )}
          ItemSeparatorComponent={() => (
            <View style={[styles.sep, { backgroundColor: colors.separator, marginLeft: 80 }]} />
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
              <View style={[styles.emptyIcon, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <ChatIcon size={32} color={colors.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Нет чатов</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Нажмите + чтобы начать переписку
              </Text>
            </View>
          }
        />
      )}

      {/* Action sheet: диалог или группа */}
      <NewChatSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onNewDialog={() => setSearchVisible(true)}
        onNewGroup={() => navigation.navigate('CreateGroup')}
      />

      {/* Поиск пользователей для диалога */}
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
  newBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  offlineBanner: { paddingVertical: 7, alignItems: 'center' },
  offlineText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  sep: { height: StyleSheet.hairlineWidth },
  errorText: { fontSize: 16, marginBottom: 12 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 4 },
  emptyTitle: { fontSize: 19, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },

  // Sheet
  sheetOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingBottom: 40, paddingTop: 10, paddingHorizontal: 0,
    borderTopWidth: 1,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 17, fontWeight: '700', paddingHorizontal: 20, marginBottom: 12 },
  sheetOption: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetOptionIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sheetOptionTexts: { flex: 1 },
  sheetOptionLabel: { fontSize: 16, fontWeight: '600' },
  sheetOptionSub: { fontSize: 13, marginTop: 2 },
});