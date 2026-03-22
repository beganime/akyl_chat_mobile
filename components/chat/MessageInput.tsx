// components/chat/MessageInput.tsx
import React, { useState, useRef } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../../store/themeStore';

interface Props {
  onSendText: (text: string) => void;
  onAttachPress?: () => void;
  disabled?: boolean;
}

export default function MessageInput({ onSendText, onAttachPress, disabled }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);
  const colors = useColors();

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setText('');
    inputRef.current?.focus();
  };

  const canSend = text.trim().length > 0 && !disabled;

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]}>
      <TouchableOpacity style={styles.iconBtn} onPress={onAttachPress} disabled={disabled}>
        <Ionicons name="attach" size={24} color={disabled ? colors.textMuted : colors.primary} />
      </TouchableOpacity>
      <TextInput
        ref={inputRef}
        style={[styles.input, { backgroundColor: colors.bgInput, color: colors.textPrimary }]}
        placeholder="Сообщение..."
        placeholderTextColor={colors.inputPlaceholder}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={4000}
        editable={!disabled}
        onSubmitEditing={Platform.OS === 'web' ? handleSend : undefined}
      />
      <TouchableOpacity
        style={[
          styles.sendBtn,
          { backgroundColor: canSend ? colors.primary : colors.bgInput }
        ]}
        onPress={handleSend}
        disabled={!canSend}
      >
        <Ionicons name="send" size={18} color={canSend ? '#fff' : colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 8, paddingVertical: 8,
    borderTopWidth: 1,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1, borderRadius: 20,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 16, maxHeight: 120, marginHorizontal: 4,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
});