import React, { useState, useRef } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Platform, Animated } from 'react-native';
import { colors, radius } from '../../constants/theme';
import { SendIcon, AttachIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';
interface Props { onSendText: (text: string) => void; onAttachPress?: () => void; disabled?: boolean; }

export default function MessageInput({ onSendText, onAttachPress, disabled }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);
  const sendScale = useRef(new Animated.Value(1)).current;
  const sendOpacity = useRef(new Animated.Value(0)).current;
  const canSend = text.trim().length > 0 && !disabled;

  const animateSendIn = () =>
    Animated.spring(sendOpacity, { toValue: 1, tension: 100, friction: 8, useNativeDriver: !IS_WEB }).start();

  const animateSendOut = () =>
    Animated.timing(sendOpacity, { toValue: 0, duration: 150, useNativeDriver: !IS_WEB }).start();

  const handleTextChange = (val: string) => {
    const wasEmpty = text.trim().length === 0;
    const isEmpty = val.trim().length === 0;
    setText(val);
    if (wasEmpty && !isEmpty) animateSendIn();
    else if (!wasEmpty && isEmpty) animateSendOut();
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    Animated.sequence([
      Animated.spring(sendScale, { toValue: 0.82, tension: 200, friction: 5, useNativeDriver: !IS_WEB }),
      Animated.spring(sendScale, { toValue: 1, tension: 200, friction: 5, useNativeDriver: !IS_WEB }),
    ]).start();
    onSendText(trimmed);
    setText('');
    animateSendOut();
    inputRef.current?.focus();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.iconBtn} onPress={onAttachPress} disabled={disabled} activeOpacity={0.7}>
        <AttachIcon size={22} color={disabled ? colors.textMuted : colors.primary} />
      </TouchableOpacity>
      <View style={[styles.inputWrap, disabled && styles.inputWrapDisabled]}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Сообщение..."
          placeholderTextColor={colors.textMuted}
          value={text}
          onChangeText={handleTextChange}
          multiline
          maxLength={4000}
          editable={!disabled}
          onSubmitEditing={IS_WEB ? handleSend : undefined}
          selectionColor={colors.primary}
        />
      </View>
      <Animated.View style={{ transform: [{ scale: sendScale }] }}>
        <TouchableOpacity
          style={[styles.sendBtn, canSend && styles.sendBtnActive]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.8}
        >
          <SendIcon size={17} color={canSend ? '#fff' : colors.textMuted} strokeWidth={canSend ? 2.2 : 1.8} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 8, paddingVertical: 8,
    backgroundColor: colors.bgCardSolid,
    borderTopWidth: 1, borderTopColor: colors.border, gap: 4,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  inputWrap: {
    flex: 1, backgroundColor: colors.bgInput, borderRadius: 22,
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 8,
    borderWidth: 1, borderColor: colors.border, maxHeight: 120, justifyContent: 'center',
  },
  inputWrapDisabled: { opacity: 0.5 },
  input: { fontSize: 16, color: colors.textPrimary, lineHeight: 22, maxHeight: 100 },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.bgInput, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  sendBtnActive: {
    backgroundColor: colors.primary, borderColor: colors.primary,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45, shadowRadius: 8, elevation: 6,
  },
});