// app/main/ProfileScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, TextInput,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { storageService } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import AvatarPicker from '../../components/common/AvatarPicker';
import { MainStackParamList } from '../../navigation/MainStack';
import { formatLastSeen } from '../../utils/time';
import apiClient from '../../services/api/client';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { useColors } from '../../store/themeStore';
import { SettingsIcon, DeviceIcon, EditIcon } from '../../components/common/Icons';
import Svg, { Defs, RadialGradient, Stop, Circle as SvgCircle } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';

function BgOrbs({ colors }: { colors: any }) {
  return (
    <Svg style={StyleSheet.absoluteFillObject} viewBox="0 0 400 800" pointerEvents="none">
      <Defs>
        <RadialGradient id="p1" cx="80%" cy="15%" r="45%">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.12"/>
          <Stop offset="100%" stopColor={colors.primary} stopOpacity="0"/>
        </RadialGradient>
      </Defs>
      <SvgCircle cx="320" cy="120" r="200" fill="url(#p1)"/>
    </Svg>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user, setUser } = useAuthStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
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
    // Показываем выбор: галерея или камера
    if (Platform.OS !== 'web') {
      Alert.alert('Сменить аватар', 'Выберите источник', [
        {
          text: 'Галерея',
          onPress: () => pickAndUpload('image'),
        },
        {
          text: 'Отмена',
          style: 'cancel',
        },
      ]);
    } else {
      pickAndUpload('image');
    }
  };

  const pickAndUpload = async (type: 'image') => {
    const media = await pickFromLibrary(type);
    if (!media) return;

    setIsUploadingAvatar(true);
    try {
      const avatarUrl = await storageService.uploadAvatar(media.uri, media.filename);
      const updated = await apiClient.put('/users/me', { avatar_url: avatarUrl });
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
      style={[styles.flex, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BgOrbs colors={colors} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={[
          styles.headerBar,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border, paddingTop: insets.top + 8 },
        ]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Профиль</Text>
          <TouchableOpacity
            style={[styles.settingsBtn, { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '30' }]}
            onPress={() => navigation.navigate('Settings')}
          >
            <SettingsIcon size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <AvatarPicker
            uri={user.avatar_url}
            name={user.name}
            size={96}
            isUploading={isUploadingAvatar}
            onPress={handleChangeAvatar}
          />

          <Text style={[styles.userName, { color: colors.textPrimary }]}>{user.name}</Text>
          <Text style={[styles.userHandle, { color: colors.primary }]}>@{user.username}</Text>
          <View style={styles.onlineRow}>
            <View style={[styles.onlineDot, { backgroundColor: user.is_online ? colors.online : colors.offline }]} />
            <Text style={[styles.onlineText, { color: colors.textMuted }]}>
              {user.is_online ? 'В сети' : formatLastSeen(user.last_seen)}
            </Text>
          </View>
        </View>

        {/* Name card */}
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
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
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
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => { setIsEditing(false); setName(user.name ?? ''); }}
              >
                <Text style={[styles.cancelBtnText, { color: colors.textMuted }]}>Отмена</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.fieldRow}
              onPress={() => { setName(user.name ?? ''); setIsEditing(true); }}
            >
              <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>{user.name}</Text>
              <EditIcon size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Username card */}
        <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>@{user.username}</Text>
            <Text style={[styles.fieldHint, { color: colors.textMuted }]}>Нельзя изменить</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={[styles.actionsSection, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          {[
            { Icon: DeviceIcon, label: 'Активные сеансы', onPress: () => navigation.navigate('Sessions') },
            { Icon: SettingsIcon, label: 'Настройки', onPress: () => navigation.navigate('Settings') },
          ].map((action, i, arr) => (
            <TouchableOpacity
              key={action.label}
              style={[
                styles.actionBtn,
                i < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
              ]}
              onPress={action.onPress}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: colors.primarySubtle }]}>
                <action.Icon size={18} color={colors.primary} strokeWidth={1.8} />
              </View>
              <Text style={[styles.actionText, { color: colors.textPrimary }]}>{action.label}</Text>
              <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {},
  headerBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  settingsBtn: {
    width: 40, height: 40, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  avatarSection: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16, gap: 6 },
  userName: { fontSize: 22, fontWeight: '700', marginTop: 8 },
  userHandle: { fontSize: 15 },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 14 },
  card: {
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1,
  },
  cardLabel: { fontSize: 11, marginBottom: 8, fontWeight: '700', letterSpacing: 1 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fieldValue: { fontSize: 16, flex: 1 },
  fieldHint: { fontSize: 13 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  editInput: {
    flex: 1, fontSize: 16, minWidth: 100,
    borderBottomWidth: 1.5, paddingBottom: 4, paddingTop: 2,
  },
  saveBtn: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  cancelBtn: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1 },
  cancelBtnText: { fontSize: 14 },
  actionsSection: {
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 20, overflow: 'hidden', borderWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  actionIconWrap: {
    width: 36, height: 36, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  actionText: { flex: 1, fontSize: 16 },
  chevron: { fontSize: 22 },
});