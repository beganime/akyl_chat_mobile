import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors } from '../../constants/theme';

interface Props {
  percent: number;
  filename?: string;
}

export default function UploadProgressBar({ percent, filename }: Props) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percent,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [percent]);

  const width = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {filename && (
          <Text style={styles.filename} numberOfLines={1}>
            📎 {filename}
          </Text>
        )}
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgCard,
    paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  filename: { fontSize: 13, color: colors.textSecondary, flex: 1, marginRight: 8 },
  percent: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  track: {
    height: 4, backgroundColor: colors.bgInput,
    borderRadius: 2, overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
});