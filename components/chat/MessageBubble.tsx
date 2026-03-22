// components/chat/MessageBubble.tsx
import React from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { Message } from '../../types';
import { useColors } from '../../store/themeStore';

interface Props {
  message: Message;
  isOwn: boolean;
}

function StatusIcon({ status, colors }: { status: Message['status']; colors: any }) {
  switch (status) {
    case 'sending':
      return <ActivityIndicator size={10} color={colors.textMuted} style={{ marginLeft: 4 }} />;
    case 'sent':
      return <Text style={[styles.statusIcon, { color: colors.bubbleOwnTime }]}>✓</Text>;
    case 'delivered':
      return <Text style={[styles.statusIcon, { color: colors.bubbleOwnTime }]}>✓✓</Text>;
    case 'read':
      return <Text style={[styles.statusIcon, { color: '#fff' }]}>✓✓</Text>;
    case 'failed':
      return <Text style={[styles.statusIcon, { color: colors.error }]}>!</Text>;
    default:
      return null;
  }
}

export default function MessageBubble({ message, isOwn }: Props) {
  const colors = useColors();

  const time = new Date(message.created_at).toLocaleTimeString('ru-RU', {
    hour: '2-digit', minute: '2-digit',
  });
  const displayText = message.text ?? message.content;

  return (
    <View style={[styles.wrapper, isOwn ? styles.wrapperOwn : styles.wrapperOther]}>
      <View style={[
        styles.bubble,
        isOwn
          ? [styles.bubbleOwn, { backgroundColor: colors.bubbleOwn }]
          : [styles.bubbleOther, { backgroundColor: colors.bubbleOther }]
      ]}>
        {message.attachment?.type === 'image' && (
          <Image source={{ uri: message.attachment.url }} style={styles.image} resizeMode="cover" />
        )}
        {message.attachment?.type === 'video' && (
          <View style={styles.videoThumb}>
            <Text style={styles.videoIcon}>▶</Text>
            <Text style={styles.videoLabel}>Видео</Text>
          </View>
        )}
        {message.attachment?.type === 'file' && (
          <View style={styles.fileBlock}>
            <Text style={styles.fileIcon}>📎</Text>
            <Text style={[styles.fileName, { color: isOwn ? '#fff' : colors.textPrimary }]}
              numberOfLines={1}>
              {message.attachment.filename ?? 'Файл'}
            </Text>
          </View>
        )}
        {!!displayText && (
          <Text style={[
            styles.text,
            { color: isOwn ? colors.bubbleOwnText : colors.bubbleOtherText }
          ]}>
            {displayText}
          </Text>
        )}
        <View style={styles.meta}>
          <Text style={[
            styles.time,
            { color: isOwn ? colors.bubbleOwnTime : colors.bubbleOtherTime }
          ]}>
            {time}
          </Text>
          {isOwn && <StatusIcon status={message.status} colors={colors} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 12, marginVertical: 2 },
  wrapperOwn: { alignItems: 'flex-end' },
  wrapperOther: { alignItems: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  bubbleOwn: { borderBottomRightRadius: 4 },
  bubbleOther: { borderBottomLeftRadius: 4 },
  text: { fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 2 },
  time: { fontSize: 11 },
  statusIcon: { fontSize: 11, marginLeft: 3 },
  image: { width: 220, height: 160, borderRadius: 12, marginBottom: 4 },
  videoThumb: {
    width: 220, height: 130, borderRadius: 12,
    backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  videoIcon: { fontSize: 36, color: '#fff' },
  videoLabel: { color: '#fff', fontSize: 13, marginTop: 4 },
  fileBlock: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, marginBottom: 4 },
  fileIcon: { fontSize: 24, marginRight: 8 },
  fileName: { fontSize: 14, flex: 1 },
});