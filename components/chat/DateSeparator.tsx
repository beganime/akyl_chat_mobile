// components/chat/DateSeparator.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColors } from '../../store/themeStore';

interface Props { date: string; }

export default function DateSeparator({ date }: Props) {
  const colors = useColors();
  const d = new Date(date);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  let label: string;
  if (diff === 0) label = 'Сегодня';
  else if (diff === 1) label = 'Вчера';
  else label = d.toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: diff > 300 ? 'numeric' : undefined,
  });

  return (
    <View style={styles.container}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginVertical: 12, paddingHorizontal: 16 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  label: { marginHorizontal: 10, fontSize: 13, fontWeight: '500' },
});