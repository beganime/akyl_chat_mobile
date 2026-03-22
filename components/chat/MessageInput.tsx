// components/chat/MessageInput.tsx
import React, { useState, useRef, useCallback } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  Platform, FlatList, Text, Animated,
} from 'react-native';
import { useColors } from '../../store/themeStore';
import { SendIcon, AttachIcon } from '../common/Icons';
import Svg, { Path, Circle } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';

// Эмодзи панель — категории
const EMOJI_CATEGORIES = [
  {
    label: '😊',
    emojis: [
      '😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇',
      '🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚',
      '😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥸',
      '😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖',
      '😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯',
    ],
  },
  {
    label: '👍',
    emojis: [
      '👍','👎','👌','🤌','✌️','🤞','🤟','🤘','🤙','👈',
      '👉','👆','🖕','👇','☝️','👋','🤚','🖐','✋','🖖',
      '👏','🙌','🤲','🤝','🙏','✍️','💪','🦾','🦿','🦵',
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔',
    ],
  },
  {
    label: '🐶',
    emojis: [
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯',
      '🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔','🐧',
      '🐦','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐝',
      '🐛','🦋','🐌','🐞','🐜','🦟','🦗','🕷','🦂','🦀',
    ],
  },
  {
    label: '🍕',
    emojis: [
      '🍕','🍔','🍟','🌭','🍿','🧂','🥓','🥚','🍳','🧇',
      '🥞','🧈','🍞','🥐','🥨','🧀','🥗','🥙','🥪','🌮',
      '🌯','🫔','🫕','🍱','🍜','🍝','🍛','🍲','🍣','🍱',
      '☕','🍵','🧃','🥤','🧋','🍺','🍻','🥂','🍷','🍸',
    ],
  },
  {
    label: '⚽',
    emojis: [
      '⚽','🏀','🏈','⚾','🥎','🏐','🏉','🎾','🥏','🎱',
      '🏓','🏸','🏒','🥍','🏏','🪃','🥅','⛳','🏹','🎣',
      '🤿','🥊','🥋','🎽','🛹','🛼','🛷','⛸️','🤺','🏇',
      '🏋️','🤸','⛹️','🤾','🏌️','🏄','🚣','🧗','🚵','🚴',
    ],
  },
];

function SmileIcon({ size = 22, color = '#888' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="1.8"/>
      <Path d="M8 14s1.5 2 4 2 4-2 4-2" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <Circle cx="9" cy="10" r="1" fill={color}/>
      <Circle cx="15" cy="10" r="1" fill={color}/>
    </Svg>
  );
}

interface Props {
  onSendText: (text: string) => void;
  onAttachPress?: () => void;
  disabled?: boolean;
}

export default function MessageInput({ onSendText, onAttachPress, disabled }: Props) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [emojiCategory, setEmojiCategory] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const colors = useColors();
  const emojiAnim = useRef(new Animated.Value(0)).current;

  const toggleEmoji = useCallback(() => {
    const next = !emojiOpen;
    setEmojiOpen(next);
    Animated.spring(emojiAnim, {
      toValue: next ? 1 : 0,
      tension: 70, friction: 12,
      useNativeDriver: false,
    }).start();
    if (!next) inputRef.current?.focus();
  }, [emojiOpen]);

  const addEmoji = useCallback((emoji: string) => {
    setText(prev => prev + emoji);
  }, []);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setText('');
    inputRef.current?.focus();
  }, [text, onSendText]);

  const canSend = text.trim().length > 0 && !disabled;

  const emojiPanelHeight = emojiAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 280],
  });

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]}>
      {/* Emoji Panel */}
      <Animated.View
        style={[
          styles.emojiPanel,
          { backgroundColor: colors.bgElevated, height: emojiPanelHeight, overflow: 'hidden' },
        ]}
      >
        {/* Category tabs */}
        <View style={[styles.emojiTabs, { borderBottomColor: colors.border }]}>
          {EMOJI_CATEGORIES.map((cat, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setEmojiCategory(i)}
              style={[
                styles.emojiTab,
                emojiCategory === i && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
              ]}
            >
              <Text style={styles.emojiTabLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* Emoji grid */}
        <FlatList
          data={EMOJI_CATEGORIES[emojiCategory].emojis}
          keyExtractor={(item) => item}
          numColumns={8}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.emojiItem}
              onPress={() => addEmoji(item)}
              activeOpacity={0.6}
            >
              <Text style={styles.emojiChar}>{item}</Text>
            </TouchableOpacity>
          )}
          showsVerticalScrollIndicator={false}
          style={styles.emojiGrid}
        />
      </Animated.View>

      {/* Input row */}
      <View style={styles.inputRow}>
        {/* Attach */}
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onAttachPress}
          disabled={disabled}
          activeOpacity={0.7}
        >
          <AttachIcon size={22} color={disabled ? colors.textMuted : colors.primary} />
        </TouchableOpacity>

        {/* Text input */}
        <View style={[
          styles.inputWrap,
          { backgroundColor: colors.bgInput, borderColor: colors.border },
        ]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: colors.textPrimary }]}
            placeholder="Сообщение..."
            placeholderTextColor={colors.inputPlaceholder}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={4000}
            editable={!disabled}
            onSubmitEditing={Platform.OS === 'web' ? handleSend : undefined}
            blurOnSubmit={false}
          />
          {/* Emoji toggle */}
          <TouchableOpacity
            onPress={toggleEmoji}
            style={styles.emojiBtn}
            activeOpacity={0.7}
          >
            <SmileIcon
              size={20}
              color={emojiOpen ? colors.primary : colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        {/* Send */}
        <TouchableOpacity
          style={[
            styles.sendBtn,
            { backgroundColor: canSend ? colors.primary : colors.bgInput },
          ]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.8}
        >
          <SendIcon size={16} color={canSend ? '#fff' : colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emojiPanel: {},
  emojiTabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
  },
  emojiTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  emojiTabLabel: { fontSize: 20 },
  emojiGrid: {
    flex: 1,
    paddingHorizontal: 4,
  },
  emojiItem: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '12.5%',
  },
  emojiChar: { fontSize: 24 },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  iconBtn: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 22,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 4,
    minHeight: 40,
    maxHeight: 120,
  },
  input: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    maxHeight: 112,
  },
  emojiBtn: {
    width: 36, height: 36,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 2,
  },
  sendBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});