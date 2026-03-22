import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, Animated, ScrollView, Modal, Alert, Image,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { authApi } from '../../services/api/auth';
import { useAuthStore } from '../../store/authStore';
import { useServerStore } from '../../store/serverStore';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { colors, radius } from '../../constants/theme';
import {
  ServerIcon, CheckCircleIcon, PlusIcon,
  CloseIcon, GlobeIcon, ChevronRightIcon,
} from '../../components/common/Icons';

// useNativeDriver не поддерживается на web
const IS_WEB = Platform.OS === 'web';

const schema = z.object({
  username: z.string().min(3, 'Минимум 3 символа'),
  password: z.string().min(6, 'Минимум 6 символов'),
});
type FormData = z.infer<typeof schema>;

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
};

// ── Server Sheet ───────────────────────────────────────────────────────────────
function ServerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const {
    servers, activeServerId, setActiveServer,
    checkServerHealth, addCustomServer, removeCustomServer,
  } = useServerStore();
  const [healthMap, setHealthMap] = useState<Record<string, boolean | null>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const slideAnim = useRef(new Animated.Value(500)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0, tension: 65, friction: 11,
          useNativeDriver: !IS_WEB,
        }),
        Animated.timing(overlayAnim, {
          toValue: 1, duration: 200,
          useNativeDriver: !IS_WEB,
        }),
      ]).start();

      // Check health for each server
      servers.forEach(async (s) => {
        setHealthMap(prev => ({ ...prev, [s.id]: null }));
        const ok = await checkServerHealth(s);
        setHealthMap(prev => ({ ...prev, [s.id]: ok }));
      });
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 500, duration: 220,
          useNativeDriver: !IS_WEB,
        }),
        Animated.timing(overlayAnim, {
          toValue: 0, duration: 200,
          useNativeDriver: !IS_WEB,
        }),
      ]).start();
    }
  }, [visible]);

  const handleAdd = async () => {
    if (!customName.trim() || !customUrl.trim()) {
      Alert.alert('Ошибка', 'Заполните название и URL');
      return;
    }
    let url = customUrl.trim().replace(/\/$/, '');
    if (!url.startsWith('http')) url = 'https://' + url;
    setIsAdding(true);
    await addCustomServer({
      name: customName.trim(),
      label: customName.trim(),
      apiBase: `${url}/api/v1`,
      wsBase: url.replace('https://', 'wss://').replace('http://', 'ws://') + '/api/v1',
    });
    setIsAdding(false);
    setShowAddForm(false);
    setCustomName('');
    setCustomUrl('');
  };

  const HealthDot = ({ id }: { id: string }) => {
    const status = healthMap[id];
    if (status === null || status === undefined) {
      return <ActivityIndicator size={12} color={colors.textMuted} />;
    }
    return (
      <View style={[
        styles.healthDot,
        { backgroundColor: status ? colors.success : colors.error },
      ]} />
    );
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.sheetOverlay, { opacity: overlayAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View style={[
        styles.sheet,
        { transform: [{ translateY: slideAnim }] },
      ]}>
        <View style={styles.sheetHandle} />

        <View style={styles.sheetHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ServerIcon size={18} color={colors.primary} />
            <Text style={styles.sheetTitle}>Выбор сервера</Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <CloseIcon size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sheetSubtitle}>
          Выберите сервер для подключения
        </Text>

        {servers.map((server) => {
          const isActive = server.id === activeServerId;
          return (
            <TouchableOpacity
              key={server.id}
              style={[styles.serverRow, isActive && styles.serverRowActive]}
              onPress={() => { setActiveServer(server.id); onClose(); }}
              activeOpacity={0.7}
            >
              <View style={[styles.serverIcon, isActive && styles.serverIconActive]}>
                <GlobeIcon size={14} color={isActive ? colors.primary : colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.serverName, isActive && { color: colors.primary }]}>
                  {server.label}
                </Text>
                <Text style={styles.serverUrl} numberOfLines={1}>{server.apiBase}</Text>
              </View>
              <HealthDot id={server.id} />
              {isActive && (
                <View style={{ marginLeft: 8 }}>
                  <CheckCircleIcon size={16} color={colors.success} />
                </View>
              )}
              {server.isCustom && (
                <TouchableOpacity
                  onPress={() => removeCustomServer(server.id)}
                  style={{ padding: 6, marginLeft: 4 }}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <CloseIcon size={13} color={colors.error} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}

        {showAddForm ? (
          <View style={styles.addForm}>
            <TextInput
              style={styles.addInput}
              placeholder="Название"
              placeholderTextColor={colors.textMuted}
              value={customName}
              onChangeText={setCustomName}
              selectionColor={colors.primary}
            />
            <TextInput
              style={styles.addInput}
              placeholder="URL сервера (https://...)"
              placeholderTextColor={colors.textMuted}
              value={customUrl}
              onChangeText={setCustomUrl}
              autoCapitalize="none"
              keyboardType="url"
              selectionColor={colors.primary}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <TouchableOpacity
                style={[styles.addFormBtn, { backgroundColor: colors.bgInput }]}
                onPress={() => setShowAddForm(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addFormBtn, { backgroundColor: colors.primary }]}
                onPress={handleAdd}
                disabled={isAdding}
              >
                {isAdding
                  ? <ActivityIndicator size={14} color="#fff" />
                  : <Text style={{ color: '#fff', fontWeight: '700' }}>Добавить</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.addServerBtn}
            onPress={() => setShowAddForm(true)}
          >
            <PlusIcon size={16} color={colors.primary} />
            <Text style={styles.addServerText}>Добавить сервер</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </Modal>
  );
}

// ── Main Login Screen ──────────────────────────────────────────────────────────
export default function LoginScreen({ navigation }: Props) {
  const { setToken, setUser } = useAuthStore();
  const { servers, activeServerId, loadFromStorage } = useServerStore();
  const [isLoading, setIsLoading] = useState(false);
  const [serverSheetVisible, setServerSheetVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    loadFromStorage();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: !IS_WEB }),
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 10, useNativeDriver: !IS_WEB }),
    ]).start();
  }, []);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });

  const activeServer = servers.find(s => s.id === activeServerId) ?? servers[0];

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const tokens = await authApi.login(data);
      await setToken(tokens.access_token);
      const user = await authApi.getMe();
      setUser(user);
    } catch (error) {
      showApiError(error, 'Неверный логин или пароль');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Background orbs */}
      <View style={styles.bgOrb1} />
      <View style={styles.bgOrb2} />
      <View style={styles.bgOrb3} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[
          styles.inner,
          { opacity: fadeAnim, transform: [{ translateY: IS_WEB ? 0 : slideAnim }] },
        ]}>

          {/* ── Logo ── */}
          <View style={styles.logoSection}>
            <View style={styles.logoGlow} />
            <View style={styles.logoBox}>
              <Image
                source={require('../../assets/favicon.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>Akyl Cheshmesi</Text>
            <Text style={styles.tagline}>Безопасный мессенджер</Text>
          </View>

          {/* ── Server selector ── */}
          <TouchableOpacity
            style={styles.serverSelector}
            onPress={() => setServerSheetVisible(true)}
            activeOpacity={0.75}
          >
            <View style={styles.serverSelectorLeft}>
              <View style={styles.serverOnlineDot} />
              <Text style={styles.serverSelectorLabel}>Сервер: </Text>
              <Text style={styles.serverSelectorName}>{activeServer?.label ?? '—'}</Text>
            </View>
            <ChevronRightIcon size={14} color={colors.primary} />
          </TouchableOpacity>

          {/* ── Fields ── */}
          <Controller
            control={control} name="username"
            render={({ field: { onChange, value, onBlur } }) => (
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
                <View style={[styles.inputWrap, errors.username && styles.inputError]}>
                  <TextInput
                    style={styles.input}
                    placeholder="@username"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    onChangeText={onChange} onBlur={onBlur} value={value}
                    selectionColor={colors.primary}
                  />
                </View>
                {errors.username && (
                  <Text style={styles.errorText}>{errors.username.message}</Text>
                )}
              </View>
            )}
          />

          <Controller
            control={control} name="password"
            render={({ field: { onChange, value, onBlur } }) => (
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>ПАРОЛЬ</Text>
                <View style={[styles.inputWrap, errors.password && styles.inputError]}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPassword}
                    onChangeText={onChange} onBlur={onBlur} value={value}
                    selectionColor={colors.primary}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(v => !v)}
                    style={styles.eyeBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={{ fontSize: 16 }}>{showPassword ? '🙈' : '👁'}</Text>
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password.message}</Text>
                )}
              </View>
            )}
          />

          {/* ── Submit ── */}
          <TouchableOpacity
            style={[styles.submitBtn, isLoading && { opacity: 0.6 }]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitText}>Войти</Text>
            }
          </TouchableOpacity>

          {/* ── Register link ── */}
          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.linkText}>
              Нет аккаунта?{' '}
              <Text style={styles.linkAccent}>Зарегистрироваться</Text>
            </Text>
          </TouchableOpacity>

          {/* ── Diagnostics ── */}
          <TouchableOpacity
            style={styles.diagBtn}
            onPress={() => navigation.navigate('Diagnostics')}
          >
            <Text style={styles.diagText}>Диагностика серверов</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      <ServerSheet
        visible={serverSheetVisible}
        onClose={() => setServerSheetVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },

  bgOrb1: {
    position: 'absolute', width: 340, height: 340, borderRadius: 170,
    backgroundColor: 'rgba(253,122,34,0.07)', top: -100, right: -100,
  },
  bgOrb2: {
    position: 'absolute', width: 240, height: 240, borderRadius: 120,
    backgroundColor: 'rgba(91,156,246,0.05)', bottom: 80, left: -80,
  },
  bgOrb3: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(253,122,34,0.04)', bottom: 200, right: -40,
  },

  scroll: {
    flexGrow: 1, justifyContent: 'center',
    paddingHorizontal: 24, paddingVertical: 48,
  },
  inner: { width: '100%', maxWidth: 420, alignSelf: 'center' },

  // Logo
  logoSection: { alignItems: 'center', marginBottom: 40, position: 'relative' },
  logoGlow: {
    position: 'absolute',
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(253,122,34,0.14)', top: -10,
  },
  logoBox: {
    width: 96, height: 96, borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 18,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 14,
  },
  logoImage: { width: 76, height: 76 },
  appName: {
    fontSize: 26, fontWeight: '800', color: colors.textPrimary,
    letterSpacing: -0.5, marginBottom: 5,
  },
  tagline: { fontSize: 14, color: colors.textMuted },

  // Server selector
  serverSelector: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11,
    marginBottom: 24,
    borderWidth: 1, borderColor: colors.borderAccent,
  },
  serverSelectorLeft: { flexDirection: 'row', alignItems: 'center' },
  serverOnlineDot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: colors.success, marginRight: 8,
  },
  serverSelectorLabel: { fontSize: 13, color: colors.textMuted },
  serverSelectorName: { fontSize: 13, fontWeight: '600', color: colors.primary },

  // Fields
  fieldWrap: { marginBottom: 18 },
  fieldLabel: {
    fontSize: 11, color: colors.textMuted,
    fontWeight: '600', marginBottom: 8, letterSpacing: 0.8,
  },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 16,
  },
  inputError: { borderColor: colors.error },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.textPrimary },
  eyeBtn: { paddingLeft: 8 },
  errorText: { color: colors.error, fontSize: 12, marginTop: 5, marginLeft: 2 },

  // Submit
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 16, alignItems: 'center',
    marginTop: 4, marginBottom: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },

  // Links
  linkBtn: { alignItems: 'center', marginBottom: 16 },
  linkText: { fontSize: 14, color: colors.textMuted },
  linkAccent: { color: colors.primary, fontWeight: '600' },
  diagBtn: { alignItems: 'center' },
  diagText: { fontSize: 12, color: colors.textMuted, textDecorationLine: 'underline' },

  // ── Sheet ──
  sheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#12121E',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingBottom: 44, paddingTop: 8,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  sheetHandle: {
    width: 38, height: 4, borderRadius: 2,
    backgroundColor: colors.border, alignSelf: 'center', marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 6,
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  sheetSubtitle: { fontSize: 13, color: colors.textMuted, marginBottom: 16, lineHeight: 18 },

  serverRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 12,
    borderRadius: radius.md, marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'transparent',
    gap: 10,
  },
  serverRowActive: {
    borderColor: colors.borderAccent,
    backgroundColor: 'rgba(253,122,34,0.07)',
  },
  serverIcon: {
    width: 34, height: 34, borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  serverIconActive: { backgroundColor: colors.primarySubtle },
  serverName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 2 },
  serverUrl: { fontSize: 11, color: colors.textMuted },
  healthDot: { width: 8, height: 8, borderRadius: 4 },

  addServerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 13, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.borderAccent,
    borderStyle: 'dashed', gap: 8, marginTop: 4,
  },
  addServerText: { fontSize: 14, color: colors.primary, fontWeight: '600' },

  addForm: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radius.md, padding: 12,
    marginTop: 4, borderWidth: 1, borderColor: colors.border, gap: 10,
  },
  addInput: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 11,
    fontSize: 14, color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.border,
  },
  addFormBtn: {
    flex: 1, paddingVertical: 11, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
});