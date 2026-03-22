// components/chat/SearchModal.tsx
import React, { useState, useCallback, useRef } from 'react';
import {
  Modal, View, Text, TextInput, FlatList,
  TouchableOpacity, StyleSheet, ActivityIndicator,
  SafeAreaView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usersApi } from '../../services/api/users';
import { chatsApi } from '../../services/api/chats';
import { User, Chat } from '../../types';
import Avatar from '../common/Avatar';
import { showApiError } from '../../utils/errorHandler';
import { useColors } from '../../store/themeStore';
import { SearchIcon, CloseIcon, ChevronRightIcon } from '../common/Icons';

interface Props {
  visible: boolean;
  onClose: () => void;
  onChatCreated: (chat: Chat) => void;
}

export default function SearchModal({ visible, onClose, onChatCreated }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (text.trim().length < 2) { setResults([]); return; }

    timerRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await usersApi.searchUsers(text.trim());
        setResults(users);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  }, []);

  // ИСПРАВЛЕНО: сначала создаём чат → сбрасываем состояние → закрываем → навигируем
  const handleSelectUser = async (user: User) => {
    if (creatingId) return;
    setCreatingId(user.id);
    try {
      const chat = await chatsApi.createChat({ target_user_id: user.id });

      // 1. Сбрасываем состояние
      setQuery('');
      setResults([]);
      setCreatingId(null);

      // 2. Закрываем модалку
      onClose();

      // 3. Небольшая задержка чтобы модалка закрылась до навигации
      setTimeout(() => {
        onChatCreated(chat);
      }, Platform.OS === 'ios' ? 350 : 100);

    } catch (error) {
      showApiError(error, 'Не удалось создать чат');
      setCreatingId(null);
    }
  };

  const handleClose = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setQuery('');
    setResults([]);
    setCreatingId(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Новый чат</Text>
          <TouchableOpacity onPress={handleClose} style={[styles.closeBtn, { backgroundColor: colors.bgInput }]}>
            <CloseIcon size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Search input */}
        <View style={[styles.searchWrap, { backgroundColor: colors.bgInput, borderColor: colors.border }]}>
          <SearchIcon size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Поиск по имени или @логину..."
            placeholderTextColor={colors.inputPlaceholder}
            value={query}
            onChangeText={handleQueryChange}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => handleQueryChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <CloseIcon size={14} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Results */}
        {isSearching ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.hint, { color: colors.textMuted, marginTop: 12 }]}>Поиск...</Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isCreating = creatingId === item.id;
              return (
                <TouchableOpacity
                  style={[
                    styles.userItem,
                    { borderBottomColor: colors.separator },
                    isCreating && { backgroundColor: colors.primarySubtle },
                  ]}
                  onPress={() => handleSelectUser(item)}
                  disabled={!!creatingId}
                  activeOpacity={0.65}
                >
                  <Avatar uri={item.avatar_url} name={item.name} size={48} />
                  <View style={styles.userInfo}>
                    <Text style={[styles.userName, { color: colors.textPrimary }]}>
                      {item.name ?? item.username}
                    </Text>
                    <Text style={[styles.userLogin, { color: colors.primary }]}>
                      @{item.username}
                    </Text>
                  </View>
                  {isCreating
                    ? <ActivityIndicator color={colors.primary} size="small" />
                    : <ChevronRightIcon size={18} color={colors.textMuted} />
                  }
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              query.length >= 2 && !isSearching ? (
                <View style={styles.center}>
                  <SearchIcon size={40} color={colors.textMuted} />
                  <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
                    Никого не найдено
                  </Text>
                  <Text style={[styles.hint, { color: colors.textMuted }]}>
                    Попробуйте другой запрос
                  </Text>
                </View>
              ) : query.length === 0 ? (
                <View style={styles.center}>
                  <Text style={[styles.hint, { color: colors.textMuted }]}>
                    Введите имя или @логин (минимум 2 символа)
                  </Text>
                </View>
              ) : null
            }
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 18, fontWeight: '700' },
  closeBtn: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1, paddingVertical: 12,
    fontSize: 16,
  },
  center: {
    flex: 1, alignItems: 'center',
    justifyContent: 'center', paddingTop: 60, gap: 10, paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  hint: { fontSize: 14, textAlign: 'center' },
  userItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '600' },
  userLogin: { fontSize: 14, marginTop: 2 },
});