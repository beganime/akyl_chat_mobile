import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { authApi } from '../../services/api/auth';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { colors } from '../../constants/theme';

const schema = z.object({
  name: z.string().min(2, 'Минимум 2 символа'),
  username: z.string().min(3, 'Минимум 3 символа')
    .regex(/^[a-zA-Z0-9_]+$/, 'Только буквы, цифры и _'),
  password: z.string().min(6, 'Минимум 6 символов'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Пароли не совпадают',
  path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Register'>;
};

export default function RegisterScreen({ navigation }: Props) {
  const [isLoading, setIsLoading] = useState(false);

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
      toast.success('Аккаунт создан! Войдите.', '✅ Регистрация');
      navigation.navigate('Login');
    } catch (error) {
      showApiError(error, 'Ошибка регистрации');
    } finally {
      setIsLoading(false);
    }
  };

  const fields: Array<{
    name: keyof FormData;
    label: string;
    secure?: boolean;
    autoCapitalize?: 'none' | 'sentences';
  }> = [
    { name: 'name', label: 'Ваше имя', autoCapitalize: 'sentences' },
    { name: 'username', label: 'Имя пользователя (@логин)', autoCapitalize: 'none' },
    { name: 'password', label: 'Пароль', secure: true, autoCapitalize: 'none' },
    { name: 'confirmPassword', label: 'Повторите пароль', secure: true, autoCapitalize: 'none' },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Регистрация</Text>
        <Text style={styles.subtitle}>Создайте аккаунт в Akyl Cheshmesi</Text>

        {fields.map(({ name, label, secure, autoCapitalize }) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field: { onChange, value, onBlur } }) => (
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>
                  {name === 'name' ? 'Имя' :
                   name === 'username' ? 'Логин' :
                   name === 'password' ? 'Пароль' : 'Подтверждение'}
                </Text>
                <TextInput
                  style={[styles.input, errors[name] && styles.inputError]}
                  placeholder={label}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={secure}
                  autoCapitalize={autoCapitalize ?? 'none'}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  selectionColor={colors.primary}
                />
                {errors[name] && (
                  <Text style={styles.errorText}>{errors[name]?.message}</Text>
                )}
              </View>
            )}
          />
        ))}

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading}
        >
          {isLoading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Создать аккаунт</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkButton} onPress={() => navigation.goBack()}>
          <Text style={styles.linkText}>Уже есть аккаунт? </Text>
          <Text style={[styles.linkText, { color: colors.primary, fontWeight: '700' }]}>
            Войти
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  inner: { padding: 24, paddingTop: 60 },
  title: {
    fontSize: 32, fontWeight: '800',
    color: colors.primary, marginBottom: 8,
  },
  subtitle: {
    fontSize: 16, color: colors.textSecondary,
    marginBottom: 36,
  },
  fieldWrap: { marginBottom: 20 },
  fieldLabel: {
    fontSize: 12, color: colors.textMuted,
    fontWeight: '600', marginBottom: 8,
    letterSpacing: 0.8, textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
  },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 13, marginTop: 6, marginLeft: 4 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  linkButton: {
    marginTop: 24, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center',
  },
  linkText: { color: colors.textSecondary, fontSize: 15 },
});