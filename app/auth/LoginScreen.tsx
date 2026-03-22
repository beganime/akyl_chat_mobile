import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { authApi } from '../../services/api/auth';
import { useAuthStore } from '../../store/authStore';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { colors } from '../../constants/theme';

const schema = z.object({
  username: z.string().min(3, 'Минимум 3 символа'),
  password: z.string().min(6, 'Минимум 6 символов'),
});
type FormData = z.infer<typeof schema>;

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation }: Props) {
  const { setToken, setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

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
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        {/* Logo area */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>💬</Text>
          </View>
          <Text style={styles.title}>AkylChat</Text>
          <Text style={styles.subtitle}>Войдите в аккаунт</Text>
        </View>

        <Controller
          control={control} name="username"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>ИМЯ ПОЛЬЗОВАТЕЛЯ</Text>
              <TextInput
                style={[styles.input, errors.username && styles.inputError]}
                placeholder="@username"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                onChangeText={onChange} onBlur={onBlur} value={value}
              />
              {errors.username && <Text style={styles.errorText}>{errors.username.message}</Text>}
            </View>
          )}
        />

        <Controller
          control={control} name="password"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>ПАРОЛЬ</Text>
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                onChangeText={onChange} onBlur={onBlur} value={value}
              />
              {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
            </View>
          )}
        />

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)} disabled={isLoading}
        >
          {isLoading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Войти</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Register')}>
          <Text style={styles.linkTextGray}>Нет аккаунта? </Text>
          <Text style={styles.linkTextAccent}>Зарегистрироваться</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 48 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  logoEmoji: { fontSize: 36 },
  title: {
    fontSize: 32, fontWeight: '800', color: colors.textPrimary,
    letterSpacing: 0.5, marginBottom: 8,
  },
  subtitle: { fontSize: 16, color: colors.textSecondary },
  fieldWrap: { marginBottom: 20 },
  fieldLabel: {
    fontSize: 11, color: colors.textMuted,
    fontWeight: '600', marginBottom: 8, letterSpacing: 0.8,
  },
  input: {
    backgroundColor: colors.bgInput, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, borderWidth: 1, borderColor: colors.border,
    color: colors.textPrimary,
  },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 13, marginTop: 6, marginLeft: 4 },
  button: {
    backgroundColor: colors.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 8, elevation: 6,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  linkButton: { marginTop: 24, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  linkTextGray: { color: colors.textSecondary, fontSize: 15 },
  linkTextAccent: { color: colors.primary, fontSize: 15, fontWeight: '700' },
});