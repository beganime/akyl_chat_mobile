// components/chat/AttachmentPicker.tsx
import React, { useRef, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity, StyleSheet,
  Animated, Platform,
} from 'react-native';
import { useColors } from '../../store/themeStore';
import { ImageIcon, CameraIcon, VideoIcon, FileIcon, CloseIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';

export interface AttachOption {
  icon: 'image' | 'camera' | 'video' | 'file';
  label: string;
  onPress: () => void;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  options: AttachOption[];
}

function OptionIcon({ type, size = 26, color }: { type: AttachOption['icon']; size?: number; color: string }) {
  switch (type) {
    case 'image': return <ImageIcon size={size} color={color} />;
    case 'camera': return <CameraIcon size={size} color={color} />;
    case 'video': return <VideoIcon size={size} color={color} />;
    case 'file': return <FileIcon size={size} color={color} />;
  }
}

export default function AttachmentPicker({ visible, onClose, options }: Props) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: !IS_WEB }),
        Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 11, useNativeDriver: !IS_WEB }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: !IS_WEB }),
        Animated.timing(slideAnim, { toValue: 300, duration: 200, useNativeDriver: !IS_WEB }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      {/* Backdrop */}
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View style={[
        styles.sheet,
        {
          backgroundColor: colors.bgElevated,
          borderColor: colors.borderStrong,
          transform: [{ translateY: slideAnim }],
        },
      ]}>
        <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Прикрепить файл</Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.bgInput }]}
          >
            <CloseIcon size={15} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.optionsGrid}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.label}
              style={styles.option}
              onPress={() => { onClose(); setTimeout(opt.onPress, 100); }}
              activeOpacity={0.7}
            >
              <View style={[
                styles.optionIcon,
                { backgroundColor: colors.primarySubtle, borderColor: colors.primary + '30' },
              ]}>
                <OptionIcon type={opt.icon} color={colors.primary} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.cancelBtn, { backgroundColor: colors.bgInput, borderColor: colors.border }]}
          onPress={onClose}
        >
          <Text style={[styles.cancelText, { color: colors.error }]}>Отмена</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingBottom: 36, paddingTop: 10, paddingHorizontal: 20,
    borderTopWidth: 1,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 18,
  },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 24,
  },
  title: { fontSize: 17, fontWeight: '700' },
  closeBtn: {
    width: 30, height: 30, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  optionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 16,
  },
  option: { alignItems: 'center', width: 72 },
  optionIcon: {
    width: 64, height: 64, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8, borderWidth: 1,
  },
  optionLabel: { fontSize: 12.5, textAlign: 'center', fontWeight: '500' },
  cancelBtn: {
    paddingVertical: 15, borderRadius: 16,
    alignItems: 'center', borderWidth: 1,
  },
  cancelText: { fontSize: 16, fontWeight: '600' },
});