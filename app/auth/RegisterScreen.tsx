// app/auth/RegisterScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
  ScrollView, Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Defs, RadialGradient, Stop, Circle as SvgCircle } from 'react-native-svg';
import { authApi } from '../../services/api/auth';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { useColors } from '../../store/themeStore';

const IS_WEB = Platform.OS === 'web';

const schema = z.object({
  name: z.string().min(2, 'Минимум 2 символа').max(60, 'Максимум 60 символов'),
  username: z
    .string()
    .min(3, 'Минимум 3 символа')
    .max(32, 'Максимум 32 символа')
    .regex(/^[a-zA-Z0-9_]+$/, 'Только буквы, цифры и _'),
  password: z.string().min(6, 'Минимум 6 символов'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Пароли не совпадают',
  path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Register'> };

function BgOrbs({ colors }: { colors: any }) {
  return (
    <Svg style={StyleSheet.absoluteFillObject} viewBox="0 0 400 900">
      <Defs>
        <RadialGradient id="r1" cx="20%" cy="10%" r="40%">
          <Stop offset="0%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0.15"/>
          <Stop offset="100%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0"/>
        </RadialGradient>
        <RadialGradient id="r2" cx="85%" cy="85%" r="40%">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.12"/>
          <Stop offset="100%" stopColor={colors.primary} stopOpacity="0"/>
        </RadialGradient>
      </Defs>
      <SvgCircle cx="80" cy="90" r="180" fill="url(#r1)"/>
      <SvgCircle cx="340" cy="765" r="180" fill="url(#r2)"/>
    </Svg>
  );
}

const FIELDS: Array<{
  name: keyof FormData;
  label: string;
  placeholder: string;
  secure?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  hint?: string;
}> = [
  { name: 'name', label: 'ИМЯ', placeholder: 'Ваше имя', autoCapitalize: 'sentences' },
  { name: 'username', label: 'ЛОГИН', placeholder: '@username', autoCapitalize: 'none', hint: 'Только буквы, цифры и _' },
  { name: 'password', label: 'ПАРОЛЬ', placeholder: '••••••••', secure: true },
  { name: 'confirmPassword', label: 'ПОВТОР ПАРОЛЯ', placeholder: '••••••••', secure: true },
];

export default function RegisterScreen({ navigation }: Props) {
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
    defaultValues: { name: '', username: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await authApi.register({
        name: data.name,
        username: data.username,
        password: data.password,
      });
      toast.success('Аккаунт создан! Войдите.');
      navigation.navigate('Login');
    } catch (error) {
      showApiError(error, 'Ошибка регистрации');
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
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 },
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
          {/* Header */}
          <View style={styles.topRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={[styles.backBtn, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <Text style={[styles.backText, { color: colors.textSecondary }]}>‹ Назад</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>Создать аккаунт</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Заполните данные для регистрации
          </Text>

          {/* Form card */}
          <View style={[styles.formCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            {FIELDS.map(({ name, label, placeholder, secure, autoCapitalize, hint }) => (
              <Controller
                key={name}
                control={control}
                name={name}
                render={({ field: { onChange, value, onBlur } }) => (
                  <View style={styles.fieldWrap}>
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{label}</Text>
                    <View style={[
                      styles.inputWrap,
                      {
                        backgroundColor: colors.bgInput,
                        borderColor: errors[name] ? colors.error : colors.border,
                      },
                    ]}>
                      <TextInput
                        style={[styles.input, { color: colors.textPrimary }]}
                        placeholder={placeholder}
                        placeholderTextColor={colors.inputPlaceholder}
                        secureTextEntry={secure}
                        autoCapitalize={autoCapitalize ?? 'none'}
                        autoCorrect={false}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        value={value}
                        selectionColor={colors.primary}
                      />
                    </View>
                    {errors[name] && (
                      <Text style={[styles.errorText, { color: colors.error }]}>
                        {errors[name]?.message}
                      </Text>
                    )}
                    {hint && !errors[name] && (
                      <Text style={[styles.hintText, { color: colors.textMuted }]}>{hint}</Text>
                    )}
                  </View>
                )}
              />
            ))}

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
                : <Text style={styles.buttonText}>Зарегистрироваться</Text>
              }
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={[styles.linkGray, { color: colors.textMuted }]}>Уже есть аккаунт? </Text>
            <Text style={[styles.linkAccent, { color: colors.primary }]}>Войти</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  inner: { width: '100%', maxWidth: 400, alignSelf: 'center' },

  topRow: { marginBottom: 24 },
  backBtn: {
    alignSelf: 'flex-start',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1,
  },
  backText: { fontSize: 15, fontWeight: '500' },

  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, marginBottom: 6 },
  subtitle: { fontSize: 15, marginBottom: 28 },

  formCard: {
    borderRadius: 24, borderWidth: 1, padding: 20, marginBottom: 20, gap: 4,
  },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: 7, letterSpacing: 1 },
  inputWrap: { borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16 },
  input: { paddingVertical: 13, fontSize: 16 },
  errorText: { fontSize: 12.5, marginTop: 4, marginLeft: 2 },
  hintText: { fontSize: 12, marginTop: 4, marginLeft: 2 },

  button: {
    borderRadius: 16, paddingVertical: 15, alignItems: 'center',
    marginTop: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },

  linkButton: { flexDirection: 'row', justifyContent: 'center' },
  linkGray: { fontSize: 15 },
  linkAccent: { fontSize: 15, fontWeight: '700' },
});