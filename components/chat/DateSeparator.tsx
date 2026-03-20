import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/theme';

interface Props { date: string; }

export default function DateSeparator({ date }: Props) {
  const d = new Date(date);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));

  let label: string;
  if (diff === 0) label = 'Сегодня';
  else if (diff === 1) label = 'Вчера';
  else label = d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: diff > 300 ? 'numeric' : undefined,
  });

  return (
    <View style={styles.container}>
      <View style={styles.pill}>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 14,
    paddingHorizontal: 16,
  },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  label: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});