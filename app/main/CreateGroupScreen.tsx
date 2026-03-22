// app/main/CreateGroupScreen.tsx
import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, Platform,
  KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usersApi } from '../../services/api/users';
import { chatsApi } from '../../services/api/chats';
import { storageService } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import { User, Chat } from '../../types';
import Avatar from '../../components/common/Avatar';
import AvatarPicker from '../../components/common/AvatarPicker';
import { useColors } from '../../store/themeStore';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { SearchIcon, CloseIcon, CheckCircleIcon, CameraIcon } from '../../components/common/Icons';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList>;
};

export default function CreateGroupScreen({ navigation }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { pickFromLibrary } = useMediaPicker();

  const [step, setStep] = useState<'members' | 'info'>('members');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);

  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState<string | undefined>();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Поиск пользователей ───────────────────────────────────────────────────
  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (text.trim().length < 2) { setSearchResults([]); return; }

    searchTimer.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await usersApi.searchUsers(text.trim());
        setSearchResults(users);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  }, []);

  const toggleUser = useCallback((user: User) => {
    setSelectedUsers(prev => {
      const exists = prev.some(u => u.id === user.id);
      if (exists) return prev.filter(u => u.id !== user.id);
      if (prev.length >= 99) {
        Alert.alert('Лимит', 'Максимум 99 участников в группе');
        return prev;
      }
      return [...prev, user];
    });
  }, []);

  const isSelected = useCallback((userId: string) =>
    selectedUsers.some(u => u.id === userId), [selectedUsers]);

  // ── Аватар группы ─────────────────────────────────────────────────────────
  const handlePickAvatar = async () => {
    const media = await pickFromLibrary('image');
    if (!media) return;
    setIsUploadingAvatar(true);
    try {
      const url = await storageService.uploadAvatar(media.uri, media.filename);
      setGroupAvatar(url);
    } catch {
      toast.error('Не удалось загрузить фото');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // ── Создать группу ────────────────────────────────────────────────────────
  const handleCreate = async () => {
    if (!groupName.trim()) {
      Alert.alert('Укажите название', 'Введите название группы');
      return;
    }
    if (selectedUsers.length < 1) {
      Alert.alert('Добавьте участников', 'Выберите хотя бы одного участника');
      return;
    }

    setIsCreating(true);
    try {
      const chat = await chatsApi.createChat({
        type: 'group',
        name: groupName.trim(),
        member_ids: selectedUsers.map(u => u.id),
        avatar_url: groupAvatar,
      });

      toast.success(`Группа "${groupName}" создана`);
      navigation.replace('Chat', {
        chatId: chat.id,
        title: chat.name ?? groupName,
        avatarUrl: chat.avatar_url,
      });
    } catch (e) {
      showApiError(e, 'Не удалось создать группу');
    } finally {
      setIsCreating(false);
    }
  };

  // ── Шаг 1: выбор участников ───────────────────────────────────────────────
  if (step === 'members') {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.headerCancel, { color: colors.primary }]}>Отмена</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Новая группа</Text>
          <TouchableOpacity
            onPress={() => selectedUsers.length > 0 && setStep('info')}
            disabled={selectedUsers.length === 0}
          >
            <Text style={[
              styles.headerNext,
              { color: selectedUsers.length > 0 ? colors.primary : colors.textMuted },
            ]}>
              Далее
            </Text>
          </TouchableOpacity>
        </View>

        {/* Selected chips */}
        {selectedUsers.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.chipsScroll, { borderBottomColor: colors.border }]}
            contentContainerStyle={styles.chipsContent}
          >
            {selectedUsers.map(user => (
              <TouchableOpacity
                key={user.id}
                style={[styles.chip, { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '40' }]}
                onPress={() => toggleUser(user)}
              >
                <Avatar uri={user.avatar_url} name={user.name} size={22} />
                <Text style={[styles.chipName, { color: colors.primary }]} numberOfLines={1}>
                  {user.name ?? user.username}
                </Text>
                <CloseIcon size={12} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Search */}
        <View style={[styles.searchWrap, { backgroundColor: colors.bgInput, borderColor: colors.border }]}>
          <SearchIcon size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Поиск пользователей..."
            placeholderTextColor={colors.inputPlaceholder}
            value={query}
            onChangeText={handleQueryChange}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {isSearching && <ActivityIndicator size="small" color={colors.primary} />}
        </View>

        {/* Counter */}
        <View style={styles.counterRow}>
          <Text style={[styles.counterText, { color: colors.textMuted }]}>
            {selectedUsers.length > 0
              ? `Выбрано: ${selectedUsers.length}`
              : 'Выберите участников группы'}
          </Text>
        </View>

        {/* Results */}
        <FlatList
          data={searchResults}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const selected = isSelected(item.id);
            return (
              <TouchableOpacity
                style={[styles.userRow, { borderBottomColor: colors.separator }]}
                onPress={() => toggleUser(item)}
                activeOpacity={0.65}
              >
                <View style={styles.userRowLeft}>
                  <Avatar uri={item.avatar_url} name={item.name} size={46} />
                  <View style={styles.userTexts}>
                    <Text style={[styles.userName, { color: colors.textPrimary }]}>
                      {item.name ?? item.username}
                    </Text>
                    <Text style={[styles.userHandle, { color: colors.textMuted }]}>
                      @{item.username}
                    </Text>
                  </View>
                </View>
                <View style={[
                  styles.checkbox,
                  {
                    backgroundColor: selected ? colors.primary : 'transparent',
                    borderColor: selected ? colors.primary : colors.borderStrong,
                  },
                ]}>
                  {selected && <Text style={styles.checkmark}>✓</Text>}
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            query.length >= 2 && !isSearching ? (
              <View style={styles.emptyCenter}>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>Никого не найдено</Text>
              </View>
            ) : query.length === 0 ? (
              <View style={styles.emptyCenter}>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Введите имя или @логин
                </Text>
              </View>
            ) : null
          }
        />
      </View>
    );
  }

  // ── Шаг 2: название и аватар ──────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => setStep('members')}>
          <Text style={[styles.headerCancel, { color: colors.primary }]}>‹ Назад</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Название группы</Text>
        <TouchableOpacity onPress={handleCreate} disabled={isCreating || !groupName.trim()}>
          {isCreating
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={[
                styles.headerNext,
                { color: groupName.trim() ? colors.primary : colors.textMuted },
              ]}>Создать</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.infoContent} keyboardShouldPersistTaps="handled">
        {/* Avatar picker */}
        <View style={styles.avatarCenter}>
          <AvatarPicker
            uri={groupAvatar}
            name={groupName || 'G'}
            size={88}
            isUploading={isUploadingAvatar}
            onPress={handlePickAvatar}
          />
          <Text style={[styles.avatarHint, { color: colors.textMuted }]}>
            Нажмите чтобы добавить фото
          </Text>
        </View>

        {/* Group name input */}
        <View style={[styles.nameCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.nameLabel, { color: colors.textMuted }]}>НАЗВАНИЕ ГРУППЫ</Text>
          <TextInput
            style={[styles.nameInput, { color: colors.textPrimary }]}
            placeholder="Введите название..."
            placeholderTextColor={colors.inputPlaceholder}
            value={groupName}
            onChangeText={setGroupName}
            maxLength={64}
            autoFocus
            selectionColor={colors.primary}
          />
          <Text style={[styles.nameCounter, { color: colors.textMuted }]}>
            {groupName.length}/64
          </Text>
        </View>

        {/* Members preview */}
        <Text style={[styles.membersLabel, { color: colors.textMuted }]}>
          УЧАСТНИКИ · {selectedUsers.length}
        </Text>
        <View style={[styles.membersCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {selectedUsers.map((user, i) => (
            <View
              key={user.id}
              style={[
                styles.memberRow,
                { borderBottomColor: colors.separator },
                i === selectedUsers.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <Avatar uri={user.avatar_url} name={user.name} size={38} />
              <View style={styles.memberTexts}>
                <Text style={[styles.memberName, { color: colors.textPrimary }]}>
                  {user.name ?? user.username}
                </Text>
                <Text style={[styles.memberHandle, { color: colors.textMuted }]}>
                  @{user.username}
                </Text>
              </View>
              <TouchableOpacity onPress={() => toggleUser(user)}>
                <CloseIcon size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCancel: { fontSize: 16, fontWeight: '500' },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  headerNext: { fontSize: 16, fontWeight: '700' },

  chipsScroll: { borderBottomWidth: StyleSheet.hairlineWidth, maxHeight: 60 },
  chipsContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, maxWidth: 160,
  },
  chipName: { fontSize: 13, fontWeight: '500', flexShrink: 1 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    margin: 12, borderRadius: 14, paddingHorizontal: 14,
    borderWidth: 1, gap: 10,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 15 },

  counterRow: { paddingHorizontal: 16, paddingBottom: 6 },
  counterText: { fontSize: 12, fontWeight: '500' },

  userRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  userRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  userTexts: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '600' },
  userHandle: { fontSize: 13, marginTop: 1 },
  checkbox: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '800' },

  emptyCenter: { paddingTop: 60, alignItems: 'center' },
  emptyText: { fontSize: 15 },

  // Step 2
  infoContent: { paddingBottom: 40 },
  avatarCenter: { alignItems: 'center', paddingVertical: 32, gap: 10 },
  avatarHint: { fontSize: 13 },

  nameCard: {
    marginHorizontal: 16, borderRadius: 18,
    padding: 16, borderWidth: 1, marginBottom: 24,
  },
  nameLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  nameInput: { fontSize: 18, fontWeight: '500', paddingVertical: 4 },
  nameCounter: { fontSize: 12, textAlign: 'right', marginTop: 6 },

  membersLabel: {
    fontSize: 11, fontWeight: '700', letterSpacing: 1,
    marginLeft: 20, marginBottom: 8,
  },
  membersCard: {
    marginHorizontal: 16, borderRadius: 18, borderWidth: 1, overflow: 'hidden',
  },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  memberTexts: { flex: 1 },
  memberName: { fontSize: 14, fontWeight: '600' },
  memberHandle: { fontSize: 12, marginTop: 1 },
});