// app/main/SettingsScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Switch, Modal, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore, useColors } from '../../store/themeStore';
import { ThemeId, THEME_META, THEMES } from '../../constants/theme';
import { MainStackParamList } from '../../navigation/MainStack';
import apiClient from '../../services/api/client';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import {
  SettingsIcon, DeviceIcon, LogoutIcon, TrashIcon,
  LockIcon, EyeIcon, BellIcon, StorageIcon, DownloadIcon,
  MoonIcon, ShieldIcon, ChevronRightIcon,
} from '../../components/common/Icons';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Settings'>;
};

function ComingSoonModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.modalBox, { backgroundColor: colors.bgModal, borderColor: colors.borderStrong }]}>
          <View style={[styles.modalIconWrap, { backgroundColor: colors.primarySubtle }]}>
            <SettingsIcon size={28} color={colors.primary} />
          </View>
          <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Скоро</Text>
          <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
            Эта функция находится в разработке и появится в ближайшем обновлении.
          </Text>
          <TouchableOpacity
            style={[styles.modalBtn, { backgroundColor: colors.primary }]}
            onPress={onClose}
          >
            <Text style={styles.modalBtnText}>Понятно</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

export default function SettingsScreen({ navigation }: Props) {
  const { user, logout } = useAuthStore();
  const { themeId, setTheme } = useThemeStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);

  const handleLogout = () => {
    Alert.alert(
      'Выйти из аккаунта',
      'Вы уверены?',
      [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Выйти', style: 'destructive', onPress: logout },
      ],
      { userInterfaceStyle: colors.isDark ? 'dark' : 'light' }
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Удалить аккаунт',
      'Это действие необратимо. Аккаунт будет анонимизирован.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.put('/users/me', { name: 'Удалённый аккаунт' });
              toast.success('Аккаунт удалён');
              setTimeout(logout, 1000);
            } catch (e) {
              showApiError(e, 'Не удалось удалить аккаунт');
            }
          },
        },
      ]
    );
  };

  const SectionHeader = ({ title }: { title: string }) => (
    <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>{title}</Text>
  );

  const SettingRow = ({
    Icon,
    label,
    value,
    onPress,
    rightEl,
    danger,
    iconColor,
  }: {
    Icon: React.FC<any>;
    label: string;
    value?: string;
    onPress?: () => void;
    rightEl?: React.ReactNode;
    danger?: boolean;
    iconColor?: string;
  }) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.separator }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      disabled={!onPress && !rightEl}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? 'rgba(231,76,60,0.12)' : colors.primarySubtle }]}>
        <Icon
          size={18}
          color={danger ? colors.error : (iconColor ?? colors.primary)}
          strokeWidth={1.8}
        />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.error : colors.textPrimary }]}>
        {label}
      </Text>
      <View style={styles.rowRight}>
        {value && <Text style={[styles.rowValue, { color: colors.textMuted }]}>{value}</Text>}
        {rightEl}
        {onPress && !rightEl && (
          <ChevronRightIcon size={18} color={colors.textMuted} strokeWidth={2} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
    >
      {/* Profile card */}
      <View style={[styles.profileCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>
            {(user?.name ?? user?.username ?? '?')[0].toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.textPrimary }]}>
            {user?.name ?? 'Пользователь'}
          </Text>
          <Text style={[styles.profileUsername, { color: colors.primary }]}>
            @{user?.username}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.editBtn, { borderColor: colors.primary }]}
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={[styles.editBtnText, { color: colors.primary }]}>Изменить</Text>
        </TouchableOpacity>
      </View>

      {/* Theme */}
      <SectionHeader title="ОФОРМЛЕНИЕ" />
      <View style={[styles.themeCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.themeTitle, { color: colors.textPrimary }]}>Тема приложения</Text>
        <View style={styles.themeGrid}>
          {(Object.keys(THEME_META) as ThemeId[]).map((id) => {
            const meta = THEME_META[id];
            const isActive = themeId === id;
            const [bg, accent] = meta.preview;
            return (
              <TouchableOpacity
                key={id}
                style={[
                  styles.themeOption,
                  {
                    borderColor: isActive ? colors.primary : colors.border,
                    borderWidth: isActive ? 2 : 1,
                  },
                ]}
                onPress={() => setTheme(id)}
                activeOpacity={0.8}
              >
                <View style={[styles.themePreview, { backgroundColor: bg }]}>
                  <View style={[styles.themeAccent, { backgroundColor: accent }]} />
                  {meta.accent && meta.accent !== accent && (
                    <View style={[styles.themeAccent2, { backgroundColor: meta.accent }]} />
                  )}
                </View>
                <Text style={[
                  styles.themeLabel,
                  {
                    color: isActive ? colors.primary : colors.textSecondary,
                    fontWeight: isActive ? '700' : '400',
                  },
                ]}>
                  {meta.emoji} {meta.label}
                </Text>
                {isActive && (
                  <View style={[styles.themeCheck, { backgroundColor: colors.primary }]}>
                    <Text style={styles.themeCheckText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Notifications */}
      <SectionHeader title="УВЕДОМЛЕНИЯ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <SettingRow
          Icon={BellIcon}
          label="Push-уведомления"
          rightEl={
            <Switch
              value={notifEnabled}
              onValueChange={(v) => { setNotifEnabled(v); setShowComingSoon(true); }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          }
        />
        <SettingRow Icon={MoonIcon} label="Не беспокоить" onPress={() => setShowComingSoon(true)} />
      </View>

      {/* Privacy */}
      <SectionHeader title="ПРИВАТНОСТЬ И БЕЗОПАСНОСТЬ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <SettingRow Icon={LockIcon} label="Двухфакторная аутентификация" onPress={() => setShowComingSoon(true)} />
        <SettingRow Icon={EyeIcon} label="Кто видит мой статус" onPress={() => setShowComingSoon(true)} />
        <SettingRow Icon={ShieldIcon} label="Заблокированные" onPress={() => setShowComingSoon(true)} />
        <SettingRow Icon={DeviceIcon} label="Активные сеансы" onPress={() => navigation.navigate('Sessions')} />
      </View>

      {/* Storage */}
      <SectionHeader title="ДАННЫЕ И ХРАНИЛИЩЕ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <SettingRow Icon={StorageIcon} label="Управление кэшем" onPress={() => setShowComingSoon(true)} />
        <SettingRow Icon={DownloadIcon} label="Автозагрузка медиа" onPress={() => setShowComingSoon(true)} />
      </View>

      {/* Account */}
      <SectionHeader title="АККАУНТ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <SettingRow
          Icon={LogoutIcon}
          label="Выйти из аккаунта"
          onPress={handleLogout}
          danger
        />
        <SettingRow
          Icon={TrashIcon}
          label="Удалить аккаунт"
          onPress={handleDeleteAccount}
          danger
        />
      </View>

      <Text style={[styles.version, { color: colors.textMuted }]}>
        AkylChat v1.0.1
      </Text>

      <ComingSoonModal visible={showComingSoon} onClose={() => setShowComingSoon(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingTop: 16 },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  avatarCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  profileUsername: { fontSize: 14 },
  editBtn: {
    borderWidth: 1.5, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  editBtnText: { fontSize: 14, fontWeight: '600' },

  sectionHeader: {
    fontSize: 11, fontWeight: '700', letterSpacing: 1.2,
    marginLeft: 20, marginTop: 24, marginBottom: 8,
  },

  themeCard: {
    marginHorizontal: 16, borderRadius: 20,
    padding: 16, borderWidth: 1, marginBottom: 4,
  },
  themeTitle: { fontSize: 15, fontWeight: '600', marginBottom: 14 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeOption: {
    width: '47%', borderRadius: 16, overflow: 'hidden', position: 'relative',
  },
  themePreview: { height: 52, width: '100%', position: 'relative' },
  themeAccent: { position: 'absolute', bottom: 8, right: 8, width: 18, height: 18, borderRadius: 9 },
  themeAccent2: { position: 'absolute', bottom: 8, right: 30, width: 18, height: 18, borderRadius: 9 },
  themeLabel: { fontSize: 12, paddingHorizontal: 10, paddingVertical: 8, lineHeight: 16 },
  themeCheck: {
    position: 'absolute', top: 8, right: 8,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  themeCheckText: { color: '#fff', fontSize: 12, fontWeight: '800' },

  section: {
    marginHorizontal: 16, borderRadius: 20,
    overflow: 'hidden', borderWidth: 1,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: 36, height: 36, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  rowLabel: { flex: 1, fontSize: 16 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontSize: 14 },

  version: { textAlign: 'center', marginTop: 32, fontSize: 13 },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center',
  },
  modalBox: {
    width: 300, borderRadius: 28, padding: 28,
    alignItems: 'center', borderWidth: 1,
  },
  modalIconWrap: {
    width: 64, height: 64, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 10 },
  modalSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  modalBtn: {
    paddingHorizontal: 32, paddingVertical: 13,
    borderRadius: 16, width: '100%', alignItems: 'center',
  },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});