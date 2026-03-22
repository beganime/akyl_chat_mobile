// components/chat/UploadProgressBar.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useColors } from '../../store/themeStore';
import { FileIcon } from '../common/Icons';

interface Props {
  percent: number;
  filename?: string;
}

export default function UploadProgressBar({ percent, filename }: Props) {
  const colors = useColors();
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percent,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [percent]);

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primarySubtle }]}>
          <FileIcon size={14} color={colors.primary} />
        </View>
        <Text style={[styles.filename, { color: colors.textSecondary }]} numberOfLines={1}>
          {filename ?? 'Загрузка...'}
        </Text>
        <Text style={[styles.percent, { color: colors.primary }]}>{percent}%</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.bgInput }]}>
        <Animated.View style={[styles.fill, { width: barWidth, backgroundColor: colors.primary }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginBottom: 8,
  },
  iconWrap: {
    width: 26, height: 26, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  filename: { flex: 1, fontSize: 13 },
  percent: { fontSize: 13, fontWeight: '700', minWidth: 36, textAlign: 'right' },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
});