// components/common/AvatarPicker.tsx
import React, { useRef } from 'react';
import {
  View, TouchableOpacity, StyleSheet,
  ActivityIndicator, Animated, Platform,
} from 'react-native';
import Avatar from './Avatar';
import { CameraIcon } from './Icons';
import { useColors } from '../../store/themeStore';

const IS_WEB = Platform.OS === 'web';

interface Props {
  uri?: string;
  name?: string;
  size?: number;
  isUploading?: boolean;
  onPress: () => void;
}

export default function AvatarPicker({
  uri, name, size = 96, isUploading = false, onPress,
}: Props) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.93, tension: 100, friction: 8, useNativeDriver: !IS_WEB }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 8, useNativeDriver: !IS_WEB }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={isUploading}
      activeOpacity={0.85}
    >
      <Animated.View style={[styles.wrap, { transform: [{ scale: scaleAnim }] }]}>
        {isUploading ? (
          <View style={[
            styles.loadingCircle,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary },
          ]}>
            <ActivityIndicator color="#fff" size="large" />
          </View>
        ) : (
          <Avatar uri={uri} name={name} size={size} />
        )}

        {/* Camera badge */}
        {!isUploading && (
          <View style={[
            styles.badge,
            {
              width: size * 0.32,
              height: size * 0.32,
              borderRadius: size * 0.16,
              backgroundColor: colors.primary,
              borderColor: colors.bg,
              bottom: 0,
              right: 0,
            },
          ]}>
            <CameraIcon size={size * 0.16} color="#fff" strokeWidth={2} />
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  loadingCircle: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
});