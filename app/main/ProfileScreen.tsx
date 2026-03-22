// app/main/ProfileScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { storageService } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import Avatar from '../../components/common/Avatar';
import { MainStackParamList } from '../../navigation/MainStack';
import { formatLastSeen } from '../../utils/time';
import apiClient from '../../services/api/client';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { useColors } from '../../store/themeStore';

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user, setUser } = useAuthStore();
  const colors = useColors();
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

  if (!user) return null;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.content}
      >
        {/* Шапка */}
        <View style={[styles.headerBar, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Профиль</Text>
          <TouchableOpacity
            style={[styles.settingsBtn, { backgroundColor: colors.bgInput }]}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Аватар */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={handleChangeAvatar}
            disabled={isUploadingAvatar}
            style={styles.avatarWrap}
          >
            {isUploadingAvatar ? (
              <View style={[styles.avatarLoading, { backgroundColor: colors.primary }]}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : (
              <Avatar uri={user.avatar_url} name={user.name} size={96} />
            )}
            <View style={[styles.avatarBadge, { backgroundColor: colors.bgCard, borderColor: colors.bg }]}>
              <Text style={styles.avatarBadgeText}>📷</Text>
            </View>
          </TouchableOpacity>

          <Text style={[styles.userName, { color: colors.textPrimary }]}>{user.name}</Text>
          <Text style={[styles.userHandle, { color: colors.primary }]}>@{user.username}</Text>
          <View style={styles.onlineRow}>
            <View style={[styles.onlineDot, {
              backgroundColor: user.is_online ? colors.online : colors.offline
            }]} />
            <Text style={[styles.onlineText, { color: colors.textMuted }]}>
              {user.is_online ? 'В сети' : formatLastSeen(user.last_seen)}
            </Text>
          </View>
        </View>

        {/* Карточка имени */}
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>ИМЯ</Text>
          {isEditing ? (
            <View style={styles.editRow}>
              <TextInput
                style={[styles.editInput, { color: colors.textPrimary, borderBottomColor: colors.primary }]}
                value={name}
                onChangeText={setName}
                autoFocus
                maxLength={60}
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.primary}
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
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
              onPress={() => { setName(user.name ?? ''); setIsEditing(true); }}
            >
              <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>{user.name}</Text>
              <Text style={styles.editIcon}>✏️</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Карточка логина */}
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>@{user.username}</Text>
          </View>
        </View>

        {/* Действия */}
        <View style={[styles.actionsSection, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {[
            { icon: '📱', label: 'Активные сеансы', onPress: () => navigation.navigate('Sessions') },
            { icon: '⚙️', label: 'Настройки', onPress: () => navigation.navigate('Settings') },
          ].map((action, i, arr) => (
            <TouchableOpacity
              key={action.label}
              style={[
                styles.actionBtn,
                i < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
              ]}
              onPress={action.onPress}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: colors.bgInput }]}>
                <Text style={styles.actionEmoji}>{action.icon}</Text>
              </View>
              <Text style={[styles.actionText, { color: colors.textPrimary }]}>{action.label}</Text>
              <Text style={[styles.actionArrow, { color: colors.textMuted }]}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },

  headerBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', letterSpacing: 0.3 },
  settingsBtn: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  settingsIcon: { fontSize: 18 },

  avatarSection: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 },
  avatarWrap: { position: 'relative', marginBottom: 14 },
  avatarLoading: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    borderRadius: 14, width: 28, height: 28,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
  },
  avatarBadgeText: { fontSize: 14 },
  userName: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  userHandle: { fontSize: 15, marginBottom: 8 },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 14 },

  card: {
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1,
  },
  cardLabel: { fontSize: 11, marginBottom: 8, fontWeight: '600', letterSpacing: 0.8 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fieldValue: { fontSize: 16, flex: 1 },
  editIcon: { fontSize: 16 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  editInput: {
    flex: 1, fontSize: 16,
    borderBottomWidth: 1, paddingBottom: 4, paddingTop: 2,
  },
  saveBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  actionsSection: {
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 16, overflow: 'hidden', borderWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  actionIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  actionEmoji: { fontSize: 18 },
  actionText: { flex: 1, fontSize: 16 },
  actionArrow: { fontSize: 22 },
});