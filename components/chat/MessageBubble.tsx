// components/chat/MessageBubble.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ActivityIndicator,
  TouchableOpacity, Image, Dimensions,
} from 'react-native';
import { Message } from '../../types';
import { useColors } from '../../store/themeStore';
import { FileIcon } from '../common/Icons';
import VideoPlayer from './VideoPlayer';
import MediaViewer from './MediaViewer';

const { width: SW } = Dimensions.get('window');
const BUBBLE_MAX_W = SW * 0.74;
const IMG_W = Math.min(SW * 0.62, 250);

interface Props {
  message: Message;
  isOwn: boolean;
  onLongPress?: () => void;
  showSenderName?: boolean; // для группового чата
}

function StatusTick({ status, colors }: { status: Message['status']; colors: any }) {
  if (status === 'sending') return <ActivityIndicator size={10} color={colors.textMuted} style={{ marginLeft: 4 }} />;
  const color = status === 'failed' ? colors.error : status === 'read' ? '#60C8FF' : colors.bubbleOwnTime;
  const text = status === 'sent' ? '✓' : (status === 'delivered' || status === 'read') ? '✓✓' : '!';
  return <Text style={[styles.statusTick, { color }]}>{text}</Text>;
}

export default function MessageBubble({ message, isOwn, onLongPress, showSenderName }: Props) {
  const colors = useColors();
  const [imgLoading, setImgLoading] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);

  const time = new Date(message.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const displayText = message.text ?? message.content;
  const att = message.attachment;
  const isImage = att?.type === 'image';
  const isVideo = att?.type === 'video';
  const isFile = att?.type === 'file';
  const hasMedia = isImage || isVideo;

  const bubbleBg = isOwn ? colors.bubbleOwn : colors.bubbleOther;
  const borderRadius = isOwn
    ? { borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 18, borderBottomRightRadius: 5 }
    : { borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 5, borderBottomRightRadius: 18 };

  // Детерминированный цвет имени отправителя
  const senderColor = (() => {
    if (!message.sender?.name) return colors.primary;
    const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
    let h = 0;
    for (let i = 0; i < message.sender.name.length; i++) h = (h * 31 + message.sender.name.charCodeAt(i)) & 0xffff;
    return COLORS[h % COLORS.length];
  })();

  return (
    <View style={[styles.wrapper, isOwn ? styles.own : styles.other]}>
      {/* Имя отправителя в группе */}
      {showSenderName && message.sender?.name && (
        <Text style={[styles.senderName, { color: senderColor, marginLeft: 4 }]}>
          {message.sender.name}
        </Text>
      )}

      <TouchableOpacity
        onLongPress={onLongPress}
        delayLongPress={350}
        activeOpacity={0.85}
        style={[
          styles.bubble,
          borderRadius,
          { backgroundColor: bubbleBg, maxWidth: BUBBLE_MAX_W },
          hasMedia && !displayText && styles.bubbleBareMedia,
        ]}
      >
        {/* Изображение */}
        {isImage && att?.url && (
          <>
            <TouchableOpacity onPress={() => setViewerOpen(true)} activeOpacity={0.92}>
              <Image
                source={{ uri: att.url }}
                style={[styles.img, { backgroundColor: colors.bgInput }]}
                resizeMode="cover"
                onLoad={() => setImgLoading(false)}
              />
              {imgLoading && (
                <View style={[styles.imgLoader, { backgroundColor: colors.bgInput }]}>
                  <ActivityIndicator color={colors.primary} />
                </View>
              )}
            </TouchableOpacity>
            <MediaViewer visible={viewerOpen} uri={att.url} type="image" filename={att.filename} onClose={() => setViewerOpen(false)} />
          </>
        )}

        {/* Видео */}
        {isVideo && att?.url && (
          <VideoPlayer uri={att.url} width={IMG_W} filename={att.filename} />
        )}

        {/* Файл */}
        {isFile && (
          <View style={[styles.fileRow, { backgroundColor: colors.bgInput }]}>
            <View style={[styles.fileIconBg, { backgroundColor: colors.primarySubtle }]}>
              <FileIcon size={20} color={colors.primary} />
            </View>
            <View style={styles.fileTexts}>
              <Text style={[styles.fileName, { color: isOwn ? colors.bubbleOwnText : colors.bubbleOtherText }]} numberOfLines={2}>
                {att?.filename ?? 'Файл'}
              </Text>
              {att?.size != null && (
                <Text style={[styles.fileSize, { color: isOwn ? colors.bubbleOwnTime : colors.bubbleOtherTime }]}>
                  {att.size > 1024 * 1024 ? `${(att.size / (1024 * 1024)).toFixed(1)} МБ` : `${(att.size / 1024).toFixed(1)} КБ`}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Текст */}
        {!!displayText && (
          <Text style={[styles.text, { color: isOwn ? colors.bubbleOwnText : colors.bubbleOtherText }, hasMedia && { marginTop: 6 }]}>
            {displayText}
          </Text>
        )}

        {/* Время + статус */}
        <View style={[styles.meta, isOwn ? styles.metaOwn : styles.metaOther]}>
          <Text style={[styles.time, { color: isOwn ? colors.bubbleOwnTime : colors.bubbleOtherTime }]}>{time}</Text>
          {isOwn && <StatusTick status={message.status} colors={colors} />}
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 10, marginVertical: 2 },
  own: { alignItems: 'flex-end' },
  other: { alignItems: 'flex-start' },
  senderName: { fontSize: 12, fontWeight: '700', marginBottom: 3 },
  bubble: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, overflow: 'hidden' },
  bubbleBareMedia: { padding: 0 },
  img: { width: IMG_W, height: IMG_W * 0.72, borderRadius: 14 },
  imgLoader: { position: 'absolute', top: 0, left: 0, width: IMG_W, height: IMG_W * 0.72, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, marginBottom: 2, minWidth: 180 },
  fileIconBg: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  fileTexts: { flex: 1 },
  fileName: { fontSize: 13, fontWeight: '500' },
  fileSize: { fontSize: 11, marginTop: 2 },
  text: { fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaOwn: { justifyContent: 'flex-end', gap: 3 },
  metaOther: { justifyContent: 'flex-start' },
  time: { fontSize: 11 },
  statusTick: { fontSize: 11 },
});