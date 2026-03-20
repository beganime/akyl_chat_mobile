import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { colors } from '../../constants/theme';
import { FileIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';

interface Props { percent: number; filename?: string; }

export default function UploadProgressBar({ percent, filename }: Props) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percent, duration: 250, useNativeDriver: false, // width cannot use native driver
    }).start();
  }, [percent]);

  const barWidth = widthAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <FileIcon size={16} color={colors.primary} />
        {filename && <Text style={styles.filename} numberOfLines={1}>{filename}</Text>}
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: barWidth }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgCardSolid, paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  filename: { fontSize: 13, color: colors.textSecondary, flex: 1 },
  percent: { fontSize: 13, color: colors.primary, fontWeight: '700', minWidth: 36, textAlign: 'right' },
  track: { height: 3, backgroundColor: colors.bgInput, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
});