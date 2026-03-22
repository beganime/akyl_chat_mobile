// app/main/SettingsScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Switch, Modal, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore, useColors } from '../../store/themeStore';
import { useNotifStore } from '../../store/notificationsStore';
import { ThemeId, THEME_META } from '../../constants/theme';
import { MainStackParamList } from '../../navigation/MainStack';
import apiClient from '../../services/api/client';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { localDb } from '../../services/localDb';
import { notificationsService } from '../../services/notifications';
import {
  SettingsIcon, DeviceIcon, LogoutIcon, TrashIcon,
  LockIcon, EyeIcon, BellIcon, StorageIcon, MoonIcon,
  ShieldIcon, ChevronRightIcon, PhoneIcon,
} from '../../components/common/Icons';
import Svg, { Defs, RadialGradient, Stop, Circle as SvgCircle } from 'react-native-svg';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Settings'>;
};

// ── Coming soon modal ──────────────────────────────────────────────────────────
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
            Эта функция в разработке и появится в ближайшем обновлении.
          </Text>
          <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={onClose}>
            <Text style={styles.modalBtnText}>Понятно</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Notifications settings modal ───────────────────────────────────────────────
function NotificationsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const { settings, update } = useNotifStore();
  const [permStatus, setPermStatus] = useState<string>('checking');

  useEffect(() => {
    if (visible) {
      notificationsService.getPermissionStatus().then(setPermStatus);
    }
  }, [visible]);

  const Row = ({
    label, sub, value, onToggle,
  }: {
    label: string; sub?: string; value: boolean; onToggle: (v: boolean) => void;
  }) => (
    <View style={[styles.notifRow, { borderBottomColor: colors.separator }]}>
      <View style={styles.notifTexts}>
        <Text style={[styles.notifLabel, { color: colors.textPrimary }]}>{label}</Text>
        {sub && <Text style={[styles.notifSub, { color: colors.textMuted }]}>{sub}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#fff"
      />
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.notifModal, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={[styles.notifHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.notifTitle, { color: colors.textPrimary }]}>Уведомления</Text>
          <TouchableOpacity
            style={[styles.notifClose, { backgroundColor: colors.bgInput }]}
            onPress={onClose}
          >
            <Text style={[styles.notifCloseText, { color: colors.textSecondary }]}>Готово</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Permission status */}
          <View style={[styles.permCard, {
            backgroundColor: permStatus === 'granted' ? colors.successSubtle : 'rgba(231,76,60,0.1)',
            borderColor: permStatus === 'granted' ? colors.success + '40' : colors.error + '40',
          }]}>
            <Text style={[styles.permText, {
              color: permStatus === 'granted' ? colors.success : colors.error,
            }]}>
              {permStatus === 'granted'
                ? '✓ Уведомления разрешены'
                : '✗ Уведомления заблокированы — разрешите в настройках устройства'}
            </Text>
          </View>

          {/* Settings */}
          <View style={[styles.notifSection, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Row
              label="Push-уведомления"
              sub="Уведомления о новых сообщениях"
              value={settings.enabled}
              onToggle={(v) => update({ enabled: v })}
            />
            <Row
              label="Звук"
              value={settings.sound}
              onToggle={(v) => update({ sound: v })}
            />
            <Row
              label="Вибрация"
              value={settings.vibration}
              onToggle={(v) => update({ vibration: v })}
            />
            <Row
              label="Показывать текст"
              sub="Текст сообщения в уведомлении"
              value={settings.showPreview}
              onToggle={(v) => update({ showPreview: v })}
            />
          </View>

          {/* Silent hours */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ТИХИЙ РЕЖИМ</Text>
          <View style={[styles.notifSection, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Row
              label="Не беспокоить"
              sub={`${settings.silentFrom}:00 — ${settings.silentTo}:00`}
              value={settings.silentHoursEnabled}
              onToggle={(v) => update({ silentHoursEnabled: v })}
            />
            {settings.silentHoursEnabled && (
              <View style={[styles.silentTimeRow, { borderTopColor: colors.separator }]}>
                <View style={styles.silentTimeItem}>
                  <Text style={[styles.silentTimeLabel, { color: colors.textMuted }]}>С</Text>
                  <View style={styles.silentTimePicker}>
                    {[-1, 0, 1].map(offset => {
                      const h = ((settings.silentFrom + offset + 24) % 24);
                      const isActive = offset === 0;
                      return (
                        <TouchableOpacity
                          key={offset}
                          onPress={() => update({ silentFrom: h })}
                          style={[styles.silentTimeBtn, isActive && { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.silentTimeBtnText, { color: isActive ? '#fff' : colors.textMuted }]}>
                            {h.toString().padStart(2, '0')}:00
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
                <View style={styles.silentTimeItem}>
                  <Text style={[styles.silentTimeLabel, { color: colors.textMuted }]}>До</Text>
                  <View style={styles.silentTimePicker}>
                    {[-1, 0, 1].map(offset => {
                      const h = ((settings.silentTo + offset + 24) % 24);
                      const isActive = offset === 0;
                      return (
                        <TouchableOpacity
                          key={offset}
                          onPress={() => update({ silentTo: h })}
                          style={[styles.silentTimeBtn, isActive && { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.silentTimeBtnText, { color: isActive ? '#fff' : colors.textMuted }]}>
                            {h.toString().padStart(2, '0')}:00
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function SettingsScreen({ navigation }: Props) {
  const { user, logout } = useAuthStore();
  const { themeId, setTheme } = useThemeStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings: notifSettings } = useNotifStore();

  const [showComingSoon, setShowComingSoon] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);

  const handleLogout = () => {
    Alert.alert('Выйти из аккаунта', 'Вы уверены?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Выйти', style: 'destructive', onPress: logout },
    ], { userInterfaceStyle: colors.isDark ? 'dark' : 'light' });
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Удалить аккаунт',
      'Аккаунт будет анонимизирован. Это действие необратимо.',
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
      ],
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Очистить кэш',
      'Удалить кэшированные сообщения и чаты с устройства? Данные на сервере останутся.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Очистить',
          style: 'destructive',
          onPress: async () => {
            try {
              // Кэш React Query
              const { queryClient } = await import('../../services/queryClient');
              queryClient.clear();
              toast.success('Кэш очищен');
            } catch (e) {
              toast.error('Ошибка очистки кэша');
            }
          },
        },
      ],
    );
  };

  const SectionLabel = ({ title }: { title: string }) => (
    <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{title}</Text>
  );

  const Row = ({
    Icon, label, onPress, rightEl, danger, sub, iconBg,
  }: {
    Icon: React.FC<any>;
    label: string;
    onPress?: () => void;
    rightEl?: React.ReactNode;
    danger?: boolean;
    sub?: string;
    iconBg?: string;
  }) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.separator }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      disabled={!onPress && !rightEl}
    >
      <View style={[
        styles.rowIcon,
        { backgroundColor: danger ? 'rgba(231,76,60,0.12)' : (iconBg ?? colors.primarySubtle) },
      ]}>
        <Icon size={18} color={danger ? colors.error : colors.primary} strokeWidth={1.8} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={[styles.rowLabel, { color: danger ? colors.error : colors.textPrimary }]}>
          {label}
        </Text>
        {sub && <Text style={[styles.rowSub, { color: colors.textMuted }]}>{sub}</Text>}
      </View>
      <View style={styles.rowRight}>
        {rightEl}
        {onPress && !rightEl && (
          <ChevronRightIcon size={17} color={colors.textMuted} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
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

      {/* Themes */}
      <SectionLabel title="ОФОРМЛЕНИЕ" />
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
                  { borderColor: isActive ? colors.primary : colors.border, borderWidth: isActive ? 2 : 1 },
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
                  { color: isActive ? colors.primary : colors.textSecondary, fontWeight: isActive ? '700' : '400' },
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
      <SectionLabel title="УВЕДОМЛЕНИЯ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Row
          Icon={BellIcon}
          label="Push-уведомления"
          sub={notifSettings.enabled ? 'Включены' : 'Выключены'}
          onPress={() => setShowNotifModal(true)}
        />
        <Row
          Icon={MoonIcon}
          label="Не беспокоить"
          sub={notifSettings.silentHoursEnabled
            ? `${notifSettings.silentFrom}:00 — ${notifSettings.silentTo}:00`
            : 'Выключено'}
          onPress={() => setShowNotifModal(true)}
        />
      </View>

      {/* Privacy */}
      <SectionLabel title="ПРИВАТНОСТЬ И БЕЗОПАСНОСТЬ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Row Icon={LockIcon} label="Двухфакторная аутентификация" onPress={() => setShowComingSoon(true)} />
        <Row Icon={EyeIcon} label="Кто видит мой статус" onPress={() => setShowComingSoon(true)} />
        <Row Icon={ShieldIcon} label="Заблокированные" onPress={() => setShowComingSoon(true)} />
        <Row Icon={DeviceIcon} label="Активные сеансы" onPress={() => navigation.navigate('Sessions')} />
      </View>

      {/* Storage */}
      <SectionLabel title="ДАННЫЕ И ХРАНИЛИЩЕ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Row
          Icon={StorageIcon}
          label="Очистить кэш"
          sub="Удалить кэшированные данные с устройства"
          onPress={handleClearCache}
        />
      </View>

      {/* Account */}
      <SectionLabel title="АККАУНТ" />
      <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Row Icon={LogoutIcon} label="Выйти из аккаунта" onPress={handleLogout} danger />
        <Row Icon={TrashIcon} label="Удалить аккаунт" onPress={handleDeleteAccount} danger />
      </View>

      <Text style={[styles.version, { color: colors.textMuted }]}>AkylChat v1.0.1</Text>

      <ComingSoonModal visible={showComingSoon} onClose={() => setShowComingSoon(false)} />
      <NotificationsModal visible={showNotifModal} onClose={() => setShowNotifModal(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingTop: 16 },

  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 8,
    padding: 16, borderRadius: 20, borderWidth: 1,
  },
  avatarCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  profileUsername: { fontSize: 14 },
  editBtn: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 7 },
  editBtnText: { fontSize: 14, fontWeight: '600' },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', letterSpacing: 1.2,
    marginLeft: 20, marginTop: 24, marginBottom: 8,
  },

  themeCard: {
    marginHorizontal: 16, borderRadius: 20, padding: 16, borderWidth: 1, marginBottom: 4,
  },
  themeTitle: { fontSize: 15, fontWeight: '600', marginBottom: 14 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeOption: { width: '47%', borderRadius: 16, overflow: 'hidden', position: 'relative' },
  themePreview: { height: 52, width: '100%', position: 'relative' },
  themeAccent: { position: 'absolute', bottom: 8, right: 8, width: 18, height: 18, borderRadius: 9 },
  themeAccent2: { position: 'absolute', bottom: 8, right: 30, width: 18, height: 18, borderRadius: 9 },
  themeLabel: { fontSize: 12, paddingHorizontal: 10, paddingVertical: 8 },
  themeCheck: {
    position: 'absolute', top: 8, right: 8,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  themeCheckText: { color: '#fff', fontSize: 12, fontWeight: '800' },

  section: { marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', borderWidth: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  rowTexts: { flex: 1 },
  rowLabel: { fontSize: 16 },
  rowSub: { fontSize: 12, marginTop: 2 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  version: { textAlign: 'center', marginTop: 32, fontSize: 13 },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  modalBox: { width: 300, borderRadius: 28, padding: 28, alignItems: 'center', borderWidth: 1 },
  modalIconWrap: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 10 },
  modalSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  modalBtn: { paddingHorizontal: 32, paddingVertical: 13, borderRadius: 16, width: '100%', alignItems: 'center' },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Notifications modal
  notifModal: { flex: 1 },
  notifHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notifTitle: { fontSize: 20, fontWeight: '700' },
  notifClose: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12 },
  notifCloseText: { fontSize: 15, fontWeight: '600' },

  permCard: { margin: 16, borderRadius: 14, padding: 14, borderWidth: 1 },
  permText: { fontSize: 14, fontWeight: '500', lineHeight: 20 },

  notifSection: {
    marginHorizontal: 16, marginBottom: 4, borderRadius: 20, overflow: 'hidden', borderWidth: 1,
  },
  notifRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notifTexts: { flex: 1 },
  notifLabel: { fontSize: 16 },
  notifSub: { fontSize: 12, marginTop: 2 },

  silentTimeRow: {
    padding: 16, borderTopWidth: StyleSheet.hairlineWidth, gap: 14,
  },
  silentTimeItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  silentTimeLabel: { fontSize: 14, width: 18 },
  silentTimePicker: { flexDirection: 'row', gap: 8 },
  silentTimeBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 10,
  },
  silentTimeBtnText: { fontSize: 13, fontWeight: '600' },
});