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
    day: 'numeric', month: 'long', year: diff > 300 ? 'numeric' : undefined,
  });

  return (
    <View style={styles.container}>
      <View style={styles.line} />
      <Text style={styles.label}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginVertical: 12, paddingHorizontal: 16 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  label: { marginHorizontal: 10, fontSize: 13, color: colors.textMuted, fontWeight: '500' },
});