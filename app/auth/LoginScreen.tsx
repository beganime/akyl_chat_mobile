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
        <Text style={styles.title}>Akyl Cheshmesi</Text>
        <Text style={styles.subtitle}>Войдите в аккаунт</Text>

        <Controller
          control={control} name="username"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.fieldWrap}>
              <TextInput
                style={[styles.input, errors.username && styles.inputError]}
                placeholder="Имя пользователя"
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
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder="Пароль"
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
          <Text style={styles.linkText}>Нет аккаунта? Зарегистрироваться</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.diagButton} onPress={() => navigation.navigate('Diagnostics')}>
          <Text style={styles.diagText}>🔧 Диагностика серверов</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  title: {
    fontSize: 36, fontWeight: '800', color: colors.primary,
    textAlign: 'center', marginBottom: 8, letterSpacing: 1,
  },
  subtitle: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 40 },
  fieldWrap: { marginBottom: 16 },
  input: {
    backgroundColor: colors.bgInput, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, borderWidth: 1, borderColor: colors.border,
    color: colors.textPrimary,
  },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 13, marginTop: 4, marginLeft: 4 },
  button: {
    backgroundColor: colors.primary, borderRadius: 12,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  linkButton: { marginTop: 20, alignItems: 'center' },
  linkText: { color: colors.primary, fontSize: 15 },
  diagButton: { marginTop: 16, alignItems: 'center' },
  diagText: { color: colors.textMuted, fontSize: 13 },
});