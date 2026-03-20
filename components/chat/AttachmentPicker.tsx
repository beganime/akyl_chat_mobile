import React, { useRef, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { colors, radius } from '../../constants/theme';
import { ImageIcon, CameraIcon, VideoIcon, CloseIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';

interface Option { icon: 'image' | 'camera' | 'video'; label: string; onPress: () => void; }
interface Props { visible: boolean; onClose: () => void; options: Option[]; }

function OptionIcon({ type, size = 26 }: { type: Option['icon']; size?: number }) {
  if (type === 'image') return <ImageIcon size={size} color={colors.primary} />;
  if (type === 'camera') return <CameraIcon size={size} color={colors.primary} />;
  return <VideoIcon size={size} color={colors.primary} />;
}

export default function AttachmentPicker({ visible, onClose, options }: Props) {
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
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Прикрепить файл</Text>
          <TouchableOpacity onPress={onClose}><CloseIcon size={18} color={colors.textMuted} /></TouchableOpacity>
        </View>
        <View style={styles.optionsRow}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.label}
              style={styles.option}
              onPress={() => { onClose(); opt.onPress(); }}
              activeOpacity={0.7}
            >
              <View style={styles.optionIcon}><OptionIcon type={opt.icon} /></View>
              <Text style={styles.optionLabel}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelText}>Отмена</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#141422', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingBottom: 36, paddingTop: 8, paddingHorizontal: 20,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border, alignSelf: 'center', marginBottom: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  title: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  option: { alignItems: 'center', width: 80 },
  optionIcon: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: colors.bgInput, alignItems: 'center', justifyContent: 'center',
    marginBottom: 8, borderWidth: 1, borderColor: colors.border,
  },
  optionLabel: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  cancelBtn: {
    marginTop: 12, paddingVertical: 14, borderRadius: radius.md,
    backgroundColor: colors.bgInput, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  cancelText: { fontSize: 16, color: colors.error, fontWeight: '600' },
});