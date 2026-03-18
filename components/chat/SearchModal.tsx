import React, { useState, useCallback } from 'react';
import {
  Modal, View, Text, TextInput, FlatList,
  TouchableOpacity, StyleSheet, ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { usersApi } from '../../services/api/users';
import { chatsApi } from '../../services/api/chats';
import { User, Chat } from '../../types';
import Avatar from '../common/Avatar';
import { showApiError } from '../../utils/errorHandler';
import { colors } from '../../constants/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onChatCreated: (chat: Chat) => void;
}

export default function SearchModal({ visible, onClose, onChatCreated }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [searchTimer, setSearchTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);
    if (searchTimer) clearTimeout(searchTimer);
    if (text.trim().length < 2) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await usersApi.searchUsers(text.trim());
        setResults(users);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    setSearchTimer(timer);
  }, [searchTimer]);

  const handleSelectUser = async (user: User) => {
    setCreatingId(user.id);
    try {
      const chat = await chatsApi.createChat({ target_user_id: user.id });
      onChatCreated(chat);
      handleClose();
    } catch (error) {
      showApiError(error, 'Не удалось создать чат');
    } finally {
      setCreatingId(null);
    }
  };

  const handleClose = () => {
    setQuery('');
    setResults([]);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Шапка */}
        <View style={styles.header}>
          <Text style={styles.title}>Новый чат</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Отмена</Text>
          </TouchableOpacity>
        </View>

        {/* Поиск */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Поиск по имени или @логину..."
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={handleQueryChange}
            autoFocus
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleQueryChange('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Результаты */}
        {isSearching ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.userItem}
                onPress={() => handleSelectUser(item)}
                disabled={creatingId === item.id}
                activeOpacity={0.7}
              >
                <Avatar uri={item.avatar_url} name={item.name} size={48} />
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{item.name}</Text>
                  <Text style={styles.userLogin}>@{item.username}</Text>
                </View>
                {creatingId === item.id
                  ? <ActivityIndicator color={colors.primary} />
                  : <Text style={styles.arrowIcon}>›</Text>
                }
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              query.length >= 2 && !isSearching ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyIcon}>🔍</Text>
                  <Text style={styles.emptyText}>Никого не найдено</Text>
                  <Text style={styles.emptySubtext}>
                    Попробуйте другой запрос
                  </Text>
                </View>
              ) : query.length === 0 ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyIcon}>✏️</Text>
                  <Text style={styles.emptyText}>Введите имя или логин</Text>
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
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: colors.bgCard,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  closeBtn: { padding: 6 },
  closeBtnText: { fontSize: 16, color: colors.primary, fontWeight: '600' },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    backgroundColor: colors.bgInput,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: {
    flex: 1, paddingVertical: 12,
    fontSize: 16, color: colors.textPrimary,
  },
  clearBtn: { fontSize: 16, color: colors.textMuted, padding: 4 },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  userItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: colors.bgCard,
  },
  userInfo: { flex: 1, marginLeft: 12 },
  userName: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  userLogin: { fontSize: 14, color: colors.primary, marginTop: 2 },
  arrowIcon: { fontSize: 22, color: colors.textMuted },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginLeft: 76,
  },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: {
    color: colors.textSecondary, fontSize: 17,
    fontWeight: '600', marginBottom: 8,
  },
  emptySubtext: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});