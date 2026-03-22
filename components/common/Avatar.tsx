// components/common/Avatar.tsx
import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useColors } from '../../store/themeStore';

interface Props {
  uri?: string;
  name?: string;
  size?: number;
}

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

// Simple hash → deterministic hue for gradient
function nameToHue(name?: string): number {
  if (!name) return 240;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  return h % 360;
}

export default function Avatar({ uri, name, size = 48 }: Props) {
  const colors = useColors();
  const style = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return <Image source={{ uri }} style={[styles.image, style]} />;
  }

  const hue = nameToHue(name);
  const bgColor = colors.isDark
    ? `hsl(${hue}, 60%, 35%)`
    : `hsl(${hue}, 55%, 50%)`;

  return (
    <View style={[styles.placeholder, style, { backgroundColor: bgColor }]}>
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { resizeMode: 'cover' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontWeight: '700' },
});