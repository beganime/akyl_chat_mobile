import React from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  StyleSheet, TouchableWithoutFeedback,
} from 'react-native';
import { colors } from '../../constants/theme';

interface Option {
  icon: string;
  label: string;
  onPress: () => void;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  options: Option[];
}

export default function AttachmentPicker({ visible, onClose, options }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheet}>
              <View style={styles.handle} />
              <Text style={styles.title}>Прикрепить файл</Text>

              <View style={styles.options}>
                {options.map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={styles.option}
                    onPress={() => { onClose(); opt.onPress(); }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionIcon}>
                      <Text style={styles.optionEmoji}>{opt.icon}</Text>
                    </View>
                    <Text style={styles.optionLabel}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 36,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  handle: {
    width: 40, height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 16, fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center', marginBottom: 24,
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 24, marginBottom: 8,
  },
  option: { alignItems: 'center', width: 80 },
  optionIcon: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.bgInput,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1, borderColor: colors.border,
  },
  optionEmoji: { fontSize: 28 },
  optionLabel: {
    fontSize: 13, color: colors.textSecondary,
    textAlign: 'center',
  },
  cancelBtn: {
    marginTop: 16, marginHorizontal: 16,
    paddingVertical: 16, borderRadius: 14,
    backgroundColor: colors.bgInput,
    alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  cancelText: { fontSize: 16, color: colors.error, fontWeight: '600' },
});