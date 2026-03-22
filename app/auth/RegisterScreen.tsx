import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView, Animated, Image,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { authApi } from '../../services/api/auth';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { colors, radius } from '../../constants/theme';

const IS_WEB = Platform.OS === 'web';

const schema = z.object({
  name: z.string().min(2, 'Минимум 2 символа'),
  username: z.string().min(3, 'Минимум 3 символа')
    .regex(/^[a-zA-Z0-9_]+$/, 'Только буквы, цифры и _'),
  password: z.string().min(6, 'Минимум 6 символов'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Пароли не совпадают', path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Register'> };

const FIELDS: Array<{
  name: keyof FormData; label: string; placeholder: string;
  secure?: boolean; autoCapitalize?: 'none' | 'sentences';
}> = [
  { name: 'name', label: 'ИМЯ', placeholder: 'Ваше полное имя', autoCapitalize: 'sentences' },
  { name: 'username', label: 'ЛОГИН', placeholder: '@username', autoCapitalize: 'none' },
  { name: 'password', label: 'ПАРОЛЬ', placeholder: '••••••••', secure: true },
  { name: 'confirmPassword', label: 'ПОВТОР ПАРОЛЯ', placeholder: '••••••••', secure: true },
];

export default function RegisterScreen({ navigation }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 450, useNativeDriver: !IS_WEB }),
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
      await authApi.register({ name: data.name, username: data.username, password: data.password });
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
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Background orbs */}
      <View style={styles.bgOrb1} />
      <View style={styles.bgOrb2} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[
          styles.inner,
          { opacity: fadeAnim, transform: [{ translateY: IS_WEB ? 0 : slideAnim }] },
        ]}>

          {/* ── Logo small ── */}
          <View style={styles.logoRow}>
            <View style={styles.logoSmall}>
              <Image
                source={require('../../assets/favicon.png')}
                style={styles.logoImg}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.title}>Регистрация</Text>
              <Text style={styles.subtitle}>Akyl Cheshmesi</Text>
            </View>
          </View>

          {/* ── Fields ── */}
          {FIELDS.map(({ name, label, placeholder, secure, autoCapitalize }) => (
            <Controller
              key={name} control={control} name={name}
              render={({ field: { onChange, value, onBlur } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>{label}</Text>
                  <View style={[styles.inputWrap, errors[name] && styles.inputError]}>
                    <TextInput
                      style={styles.input}
                      placeholder={placeholder}
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={secure}
                      autoCapitalize={autoCapitalize ?? 'none'}
                      onChangeText={onChange} onBlur={onBlur} value={value}
                      selectionColor={colors.primary}
                    />
                  </View>
                  {errors[name] && (
                    <Text style={styles.errorText}>{errors[name]?.message}</Text>
                  )}
                </View>
              )}
            />
          ))}

          <TouchableOpacity
            style={[styles.submitBtn, isLoading && { opacity: 0.6 }]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitText}>Создать аккаунт</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>
              Уже есть аккаунт?{' '}
              <Text style={styles.linkAccent}>Войти</Text>
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  bgOrb1: {
    position: 'absolute', width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(253,122,34,0.07)', top: -60, left: -80,
  },
  bgOrb2: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(91,156,246,0.05)', bottom: 60, right: -60,
  },

  scroll: {
    flexGrow: 1, justifyContent: 'center',
    paddingHorizontal: 24, paddingVertical: 48,
  },
  inner: { width: '100%', maxWidth: 420, alignSelf: 'center' },

  // Logo row
  logoRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 16, marginBottom: 36,
  },
  logoSmall: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 10, elevation: 8,
  },
  logoImg: { width: 44, height: 44 },
  title: {
    fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.4,
  },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },

  // Fields
  fieldWrap: { marginBottom: 16 },
  fieldLabel: {
    fontSize: 11, color: colors.textMuted,
    fontWeight: '600', marginBottom: 7, letterSpacing: 0.8,
  },
  inputWrap: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 16,
  },
  inputError: { borderColor: colors.error },
  input: { paddingVertical: 14, fontSize: 16, color: colors.textPrimary },
  errorText: { color: colors.error, fontSize: 12, marginTop: 5, marginLeft: 2 },

  submitBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 16, alignItems: 'center',
    marginTop: 8, marginBottom: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },

  linkBtn: { alignItems: 'center' },
  linkText: { fontSize: 14, color: colors.textMuted },
  linkAccent: { color: colors.primary, fontWeight: '600' },
});