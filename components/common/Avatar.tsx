import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors } from '../../constants/theme';

interface Props {
  uri?: string;
  name?: string;
  size?: number;
  showOnline?: boolean;
  isOnline?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

// Generate a consistent accent color from name
function getAvatarColor(name?: string): string {
  const palette = [
    '#FD7A22', '#5B9CF6', '#34D97B', '#FF6B9D',
    '#A78BFA', '#FB923C', '#22D3EE', '#FBBF24',
  ];
  if (!name) return palette[0];
  const idx = name.charCodeAt(0) % palette.length;
  return palette[idx];
}

export default function Avatar({
  uri, name, size = 48, showOnline = false, isOnline = false,
}: Props) {
  const color = getAvatarColor(name);
  const fontSize = Math.round(size * 0.36);

  const circleStyle = {
    width: size, height: size, borderRadius: size / 2,
  };

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.image, circleStyle]}
        />
      ) : (
        <View style={[styles.placeholder, circleStyle, { backgroundColor: color }]}>
          <Text style={[styles.initials, { fontSize }]}>
            {getInitials(name)}
          </Text>
        </View>
      )}

      {showOnline && (
        <View
          style={[
            styles.onlineDot,
            {
              backgroundColor: isOnline ? colors.online : colors.offline,
              width: Math.max(10, size * 0.22),
              height: Math.max(10, size * 0.22),
              borderRadius: Math.max(5, size * 0.11),
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  image: {
    resizeMode: 'cover',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0, right: 0,
    borderWidth: 2,
    borderColor: colors.bg,
  },
});