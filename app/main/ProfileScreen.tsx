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
import { colors, radius, spacing } from '../../constants/theme';
import {
  EditIcon, DeviceIcon, LogoutIcon, ChevronRightIcon,
} from '../../components/common/Icons';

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
      'Вы уверены? Вам нужно будет войти снова.',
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
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar section */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarGlow} />
          <TouchableOpacity
            onPress={handleChangeAvatar}
            disabled={isUploadingAvatar}
            style={styles.avatarWrap}
            activeOpacity={0.8}
          >
            {isUploadingAvatar ? (
              <View style={styles.avatarLoading}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : (
              <Avatar uri={user.avatar_url} name={user.name} size={96} />
            )}
            <View style={styles.avatarBadge}>
              <EditIcon size={12} color={colors.primary} />
            </View>
          </TouchableOpacity>

          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userHandle}>@{user.username}</Text>
          <View style={styles.onlineRow}>
            <View style={[
              styles.onlineDot,
              { backgroundColor: user.is_online ? colors.online : colors.offline },
            ]} />
            <Text style={styles.onlineStatus}>
              {user.is_online ? 'В сети' : formatLastSeen(user.last_seen)}
            </Text>
          </View>
        </View>

        {/* Name card */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ОСНОВНАЯ ИНФОРМАЦИЯ</Text>
          <View style={styles.card}>
            <View style={styles.fieldRow}>
              <View style={styles.fieldLeft}>
                <Text style={styles.fieldKey}>Имя</Text>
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
                  <Text style={styles.fieldValue}>{user.name}</Text>
                )}
              </View>
              {!isEditing && (
                <TouchableOpacity
                  style={styles.editIconBtn}
                  onPress={() => { setName(user.name); setIsEditing(true); }}
                >
                  <EditIcon size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.divider} />

            <View style={styles.fieldRow}>
              <View style={styles.fieldLeft}>
                <Text style={styles.fieldKey}>Логин</Text>
                <Text style={styles.fieldValue}>@{user.username}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>НАСТРОЙКИ</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => navigation.navigate('Sessions')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(253,122,34,0.12)' }]}>
                <DeviceIcon size={18} color={colors.primary} />
              </View>
              <Text style={styles.actionText}>Активные сеансы</Text>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <LogoutIcon size={18} color={colors.error} />
            <Text style={styles.logoutText}>Выйти из аккаунта</Text>
          </TouchableOpacity>
        </View>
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
  avatarGlow: {
    position: 'absolute',
    width: 160, height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(253,122,34,0.08)',
    top: 20,
  },
  avatarWrap: { position: 'relative', marginBottom: 14 },
  avatarLoading: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: colors.bgCardSolid,
    borderRadius: 12, width: 28, height: 28,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.bg,
  },
  userName: {
    fontSize: 22, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 4, letterSpacing: -0.3,
  },
  userHandle: {
    fontSize: 15, color: colors.primary, marginBottom: 10,
  },
  onlineRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  onlineDot: {
    width: 8, height: 8, borderRadius: 4,
  },
  onlineStatus: { fontSize: 13, color: colors.textMuted },

  section: { marginHorizontal: 16, marginBottom: 12 },
  sectionLabel: {
    fontSize: 11, color: colors.textMuted,
    fontWeight: '600', letterSpacing: 0.8,
    marginBottom: 8, marginLeft: 4,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginHorizontal: 16,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  fieldLeft: { flex: 1 },
  fieldKey: {
    fontSize: 12, color: colors.textMuted,
    marginBottom: 3, fontWeight: '500',
  },
  fieldValue: {
    fontSize: 16, color: colors.textPrimary, fontWeight: '500',
  },
  editIconBtn: { padding: 6 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  editInput: {
    flex: 1, fontSize: 16, color: colors.textPrimary,
    borderBottomWidth: 1, borderBottomColor: colors.primary,
    paddingBottom: 2,
  },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  actionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 14,
  },
  actionIcon: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  actionText: {
    flex: 1, fontSize: 16, color: colors.textPrimary, fontWeight: '500',
  },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 94, 107, 0.2)',
  },
  logoutText: {
    color: colors.error, fontSize: 16, fontWeight: '600',
  },
});