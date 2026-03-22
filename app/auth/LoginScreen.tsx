// app/auth/LoginScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView, Animated, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Defs, RadialGradient, Stop, Circle as SvgCircle } from 'react-native-svg';
import { authApi } from '../../services/api/auth';
import { useAuthStore } from '../../store/authStore';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { useColors } from '../../store/themeStore';

const IS_WEB = Platform.OS === 'web';

const schema = z.object({
  username: z.string().min(3, 'Минимум 3 символа'),
  password: z.string().min(6, 'Минимум 6 символов'),
});
type FormData = z.infer<typeof schema>;

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'> };

function BgOrbs({ colors }: { colors: any }) {
  return (
    <Svg style={StyleSheet.absoluteFillObject} viewBox="0 0 400 800">
      <Defs>
        <RadialGradient id="l1" cx="80%" cy="15%" r="50%">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.20"/>
          <Stop offset="100%" stopColor={colors.primary} stopOpacity="0"/>
        </RadialGradient>
        <RadialGradient id="l2" cx="15%" cy="80%" r="45%">
          <Stop offset="0%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0.12"/>
          <Stop offset="100%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0"/>
        </RadialGradient>
      </Defs>
      <SvgCircle cx="320" cy="120" r="220" fill="url(#l1)"/>
      <SvgCircle cx="60" cy="640" r="180" fill="url(#l2)"/>
    </Svg>
  );
}

export default function LoginScreen({ navigation }: Props) {
  const { setToken, setUser } = useAuthStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 480, useNativeDriver: !IS_WEB }),
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 10, useNativeDriver: !IS_WEB }),
    ]).start();
  }, []);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });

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
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BgOrbs colors={colors} />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.inner,
            { opacity: fadeAnim, transform: [{ translateY: IS_WEB ? 0 : slideAnim }] },
          ]}
        >
          {/* Logo */}
          <View style={styles.logoArea}>
            <View style={[styles.logoRing, { shadowColor: colors.primary }]}>
              <View style={[styles.logoInner, { backgroundColor: colors.primary }]}>
                <Image
                  source={require('../../assets/favicon.png')}
                  style={styles.logoImg}
                  resizeMode="contain"
                />
              </View>
            </View>
            <Text style={[styles.appName, { color: colors.textPrimary }]}>AkylChat</Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>Войдите в аккаунт</Text>
          </View>

          {/* Form card */}
          <View style={[styles.formCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            {/* Username */}
            <Controller
              control={control}
              name="username"
              render={({ field: { onChange, value, onBlur } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
                  <View style={[
                    styles.inputWrap,
                    { backgroundColor: colors.bgInput, borderColor: errors.username ? colors.error : colors.border },
                  ]}>
                    <TextInput
                      style={[styles.input, { color: colors.textPrimary }]}
                      placeholder="@username"
                      placeholderTextColor={colors.inputPlaceholder}
                      autoCapitalize="none"
                      autoCorrect={false}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      selectionColor={colors.primary}
                    />
                  </View>
                  {errors.username && (
                    <Text style={[styles.errorText, { color: colors.error }]}>{errors.username.message}</Text>
                  )}
                </View>
              )}
            />

            {/* Password */}
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value, onBlur } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>ПАРОЛЬ</Text>
                  <View style={[
                    styles.inputWrap,
                    { backgroundColor: colors.bgInput, borderColor: errors.password ? colors.error : colors.border },
                  ]}>
                    <TextInput
                      style={[styles.input, { color: colors.textPrimary }]}
                      placeholder="••••••••"
                      placeholderTextColor={colors.inputPlaceholder}
                      secureTextEntry
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      selectionColor={colors.primary}
                    />
                  </View>
                  {errors.password && (
                    <Text style={[styles.errorText, { color: colors.error }]}>{errors.password.message}</Text>
                  )}
                </View>
              )}
            />

            {/* Submit */}
            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: colors.primary, shadowColor: colors.primary },
                isLoading && styles.buttonDisabled,
              ]}
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.buttonText}>Войти</Text>
              }
            </TouchableOpacity>
          </View>

          {/* Register link */}
          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={[styles.linkTextGray, { color: colors.textMuted }]}>Нет аккаунта? </Text>
            <Text style={[styles.linkTextAccent, { color: colors.primary }]}>Зарегистрироваться</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 },
  inner: { width: '100%', maxWidth: 400, alignSelf: 'center' },

  logoArea: { alignItems: 'center', marginBottom: 36 },
  logoRing: {
    padding: 4, borderRadius: 36,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 20,
    elevation: 12, marginBottom: 18,
  },
  logoInner: {
    width: 72, height: 72, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: 56, height: 56 },
  appName: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, marginBottom: 6 },
  tagline: { fontSize: 16 },

  formCard: {
    borderRadius: 24, borderWidth: 1,
    padding: 24, marginBottom: 20,
  },
  fieldWrap: { marginBottom: 18 },
  fieldLabel: {
    fontSize: 11, fontWeight: '700', marginBottom: 8, letterSpacing: 1,
  },
  inputWrap: {
    borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16,
  },
  input: { paddingVertical: 14, fontSize: 16 },
  errorText: { fontSize: 12.5, marginTop: 5, marginLeft: 2 },

  button: {
    borderRadius: 16, paddingVertical: 16, alignItems: 'center',
    marginTop: 4,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },

  linkButton: {
    alignItems: 'center', flexDirection: 'row', justifyContent: 'center',
  },
  linkTextGray: { fontSize: 15 },
  linkTextAccent: { fontSize: 15, fontWeight: '700' },
});