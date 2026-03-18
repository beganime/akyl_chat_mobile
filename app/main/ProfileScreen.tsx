import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import { storageService } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import Avatar from '../../components/common/Avatar';
import { MainStackParamList } from '../../navigation/MainStack';
import { formatLastSeen } from '../../utils/time';
import apiClient from '../../services/api/client';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { colors } from '../../constants/theme';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Profile'>;
};

export default function ProfileScreen({ navigation }: Props) {
  const { user, setUser, logout } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const { pickFromLibrary } = useMediaPicker();

  const handleSaveName = async () => {
    if (!name.trim() || name.trim() === user?.name) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      const updated = await apiClient.put('/users/me', { name: name.trim() });
      setUser(updated.data);
      setIsEditing(false);
      toast.success('Имя обновлено');
    } catch (error) {
      showApiError(error, 'Не удалось сохранить имя');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeAvatar = async () => {
    const media = await pickFromLibrary('image');
    if (!media) return;
    setIsUploadingAvatar(true);
    try {
      const attachment = await storageService.uploadFile(media.uri, media.filename);
      const updated = await apiClient.put('/users/me', { avatar_url: attachment.url });
      setUser(updated.data);
      toast.success('Аватар обновлён');
    } catch (error) {
      showApiError(error, 'Не удалось загрузить аватар');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Выйти из аккаунта',
      'Вы уверены?',
      [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Выйти', style: 'destructive', onPress: logout },
      ],
      { userInterfaceStyle: 'dark' }
    );
  };

  if (!user) return null;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* Аватар */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={handleChangeAvatar}
            disabled={isUploadingAvatar}
            style={styles.avatarWrap}
          >
            {isUploadingAvatar ? (
              <View style={styles.avatarLoading}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : (
              <Avatar uri={user.avatar_url} name={user.name} size={96} />
            )}
            <View style={styles.avatarBadge}>
              <Text style={styles.avatarBadgeText}>✏️</Text>
            </View>
          </TouchableOpacity>

          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userHandle}>@{user.username}</Text>
          <Text style={styles.onlineStatus}>
            {user.is_online ? '🟢 В сети' : `⚫ ${formatLastSeen(user.last_seen)}`}
          </Text>
        </View>

        {/* Карточка имени */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>ИМЯ</Text>
          {isEditing ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.editInput}
                value={name}
                onChangeText={setName}
                autoFocus
                maxLength={60}
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.primary}
              />
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveName}
                disabled={isSaving}
              >
                {isSaving
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.saveBtnText}>Сохранить</Text>
                }
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.fieldRow}
              onPress={() => { setName(user.name); setIsEditing(true); }}
            >
              <Text style={styles.fieldValue}>{user.name}</Text>
              <Text style={styles.editIcon}>✏️</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Карточка логина */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldValue}>@{user.username}</Text>
          </View>
        </View>

        {/* Действия */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('Sessions')}
          >
            <View style={styles.actionIconWrap}>
              <Text style={styles.actionEmoji}>📱</Text>
            </View>
            <Text style={styles.actionText}>Активные сеансы</Text>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Кнопка выхода */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>🚪 Выйти из аккаунта</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 48 },

  avatarSection: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 16,
  },
  avatarWrap: { position: 'relative', marginBottom: 16 },
  avatarLoading: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: colors.bgCard,
    borderRadius: 14, width: 28, height: 28,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.bg,
  },
  avatarBadgeText: { fontSize: 14 },
  userName: {
    fontSize: 22, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 4,
  },
  userHandle: {
    fontSize: 15, color: colors.primary,
    marginBottom: 8,
  },
  onlineStatus: { fontSize: 14, color: colors.textMuted },

  card: {
    backgroundColor: colors.bgCard,
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  cardLabel: {
    fontSize: 11, color: colors.textMuted,
    marginBottom: 8, fontWeight: '600',
    letterSpacing: 0.8,
  },
  fieldRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldValue: { fontSize: 16, color: colors.textPrimary, flex: 1 },
  editIcon: { fontSize: 16 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  editInput: {
    flex: 1, fontSize: 16, color: colors.textPrimary,
    borderBottomWidth: 1, borderBottomColor: colors.primary,
    paddingBottom: 4, paddingTop: 2,
  },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  actionsSection: {
    backgroundColor: colors.bgCard,
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.border,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  actionIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: colors.bgInput,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  actionEmoji: { fontSize: 18 },
  actionText: { flex: 1, fontSize: 16, color: colors.textPrimary },
  actionArrow: { fontSize: 22, color: colors.textMuted },

  logoutBtn: {
    marginHorizontal: 16, marginTop: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 14, paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1, borderColor: '#3a1a1a',
  },
  logoutText: { color: colors.error, fontSize: 16, fontWeight: '600' },
});