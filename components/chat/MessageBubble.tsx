import React from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { Message } from '../../types';
import { colors } from '../../constants/theme';

interface Props {
  message: Message;
  isOwn: boolean;
}

function StatusIcon({ status }: { status: Message['status'] }) {
  switch (status) {
    case 'sending':
      return <ActivityIndicator size={10} color={colors.textMuted} style={{ marginLeft: 4 }} />;
    case 'sent':
      return <Text style={styles.statusIcon}>✓</Text>;
    case 'delivered':
      return <Text style={styles.statusIcon}>✓✓</Text>;
    case 'read':
      return <Text style={[styles.statusIcon, { color: colors.primary }]}>✓✓</Text>;
    case 'failed':
      return <Text style={[styles.statusIcon, { color: colors.error }]}>!</Text>;
    default:
      return null;
  }
}

export default function MessageBubble({ message, isOwn }: Props) {
  const time = new Date(message.created_at).toLocaleTimeString('ru-RU', {
    hour: '2-digit', minute: '2-digit',
  });
  const displayText = message.text ?? message.content;

  return (
    <View style={[styles.wrapper, isOwn ? styles.wrapperOwn : styles.wrapperOther]}>
      <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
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
          <Text style={[styles.text, isOwn ? styles.textOwn : styles.textOther]}>
            {displayText}
          </Text>
        )}
        <View style={styles.meta}>
          <Text style={[styles.time, isOwn ? styles.timeOwn : styles.timeOther]}>{time}</Text>
          {isOwn && <StatusIcon status={message.status} />}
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
  bubbleOwn: { backgroundColor: colors.bubbleOwn, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.bubbleOther, borderBottomLeftRadius: 4 },
  text: { fontSize: 16, lineHeight: 22 },
  textOwn: { color: colors.bubbleOwnText },
  textOther: { color: colors.bubbleOtherText },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 2 },
  time: { fontSize: 11 },
  timeOwn: { color: 'rgba(255,255,255,0.7)' },
  timeOther: { color: colors.textMuted },
  statusIcon: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginLeft: 3 },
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