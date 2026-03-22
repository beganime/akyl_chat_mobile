// config/toastConfig.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ToastConfig } from 'react-native-toast-message';
import { colors } from '../constants/theme';
import { CheckCircleIcon, WarningIcon, InfoIcon } from '../components/common/Icons';

interface ToastProps {
  text1?: string;
  text2?: string;
  type: 'success' | 'error' | 'info';
}

function PremiumToast({ text1, text2, type }: ToastProps) {
  const accentColor =
    type === 'success' ? colors.success :
    type === 'error' ? colors.error :
    colors.info;

  const Icon = () => {
    if (type === 'success') return <CheckCircleIcon size={18} color={accentColor} />;
    if (type === 'error') return <WarningIcon size={18} color={accentColor} />;
    return <InfoIcon size={18} color={accentColor} />;
  };

  return (
    <View style={[
      styles.toast,
      {
        backgroundColor: colors.bgCardSolid || colors.bgElevated,
        borderLeftColor: accentColor,
        borderColor: colors.borderStrong,
      },
    ]}>
      <View style={[styles.iconWrap, { backgroundColor: accentColor + '18' }]}>
        <Icon />
      </View>
      <View style={styles.content}>
        {text1 && (
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {text1}
          </Text>
        )}
        {text2 && (
          <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={2}>
            {text2}
          </Text>
        )}
      </View>
    </View>
  );
}

export const toastConfig: ToastConfig = {
  success: ({ text1, text2 }) => <PremiumToast text1={text1} text2={text2} type="success" />,
  error:   ({ text1, text2 }) => <PremiumToast text1={text1} text2={text2} type="error" />,
  info:    ({ text1, text2 }) => <PremiumToast text1={text1} text2={text2} type="info" />,
};

const styles = StyleSheet.create({
  toast: {
    width: '92%',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 3,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
    gap: 12,
  },
  iconWrap: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  content: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  body: { fontSize: 13, lineHeight: 17 },
});