import React, { useRef, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator, Animated, Platform } from 'react-native';
import { Message } from '../../types';
import { colors } from '../../constants/theme';
import { CheckIcon, DoubleCheckIcon, FileIcon, PlayIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';

interface Props { message: Message; isOwn: boolean; }

function StatusIcon({ status }: { status: Message['status'] }) {
  switch (status) {
    case 'sending': return <ActivityIndicator size={10} color="rgba(255,255,255,0.5)" style={{ marginLeft: 4 }} />;
    case 'sent': return <CheckIcon size={14} color="rgba(255,255,255,0.6)" />;
    case 'delivered': return <DoubleCheckIcon size={14} color="rgba(255,255,255,0.6)" />;
    case 'read': return <DoubleCheckIcon size={14} color="#fff" />;
    case 'failed': return <Text style={{ fontSize: 11, color: colors.error, marginLeft: 3 }}>!</Text>;
    default: return null;
  }
}

export default function MessageBubble({ message, isOwn }: Props) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  const slideAnim = useRef(new Animated.Value(isOwn ? 16 : -16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: !IS_WEB }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 90, friction: 10, useNativeDriver: !IS_WEB }),
      Animated.spring(slideAnim, { toValue: 0, tension: 90, friction: 10, useNativeDriver: !IS_WEB }),
    ]).start();
  }, []);

  const time = new Date(message.created_at).toLocaleTimeString('ru-RU', {
    hour: '2-digit', minute: '2-digit',
  });
  const displayText = message.text ?? message.content;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        isOwn ? styles.wrapperOwn : styles.wrapperOther,
        { opacity: fadeAnim, transform: [{ scale: scaleAnim }, { translateX: slideAnim }] },
      ]}
    >
      <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
        {message.attachment?.type === 'image' && (
          <Image source={{ uri: message.attachment.url }} style={styles.image} resizeMode="cover" />
        )}
        {message.attachment?.type === 'video' && (
          <View style={styles.videoThumb}>
            <View style={styles.videoPlayBtn}>
              <PlayIcon size={30} color="#fff" />
            </View>
            {message.attachment.filename && (
              <Text style={styles.videoLabel} numberOfLines={1}>{message.attachment.filename}</Text>
            )}
          </View>
        )}
        {message.attachment?.type === 'file' && (
          <View style={styles.fileBlock}>
            <View style={[styles.fileIconWrap, isOwn && styles.fileIconWrapOwn]}>
              <FileIcon size={20} color={isOwn ? 'rgba(255,255,255,0.9)' : colors.primary} />
            </View>
            <Text style={[styles.fileName, { color: isOwn ? '#fff' : colors.textPrimary }]} numberOfLines={1}>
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
          {isOwn && <View style={{ marginLeft: 3 }}><StatusIcon status={message.status} /></View>}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 12, marginVertical: 2 },
  wrapperOwn: { alignItems: 'flex-end' },
  wrapperOther: { alignItems: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  bubbleOwn: {
    backgroundColor: colors.bubbleOwn, borderBottomRightRadius: 4,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 6, elevation: 4,
  },
  bubbleOther: {
    backgroundColor: colors.bubbleOtherSolid, borderBottomLeftRadius: 4,
    borderWidth: 1, borderColor: colors.border,
  },
  text: { fontSize: 16, lineHeight: 22 },
  textOwn: { color: '#fff' },
  textOther: { color: colors.textPrimary },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 3, gap: 3 },
  time: { fontSize: 11 },
  timeOwn: { color: 'rgba(255,255,255,0.6)' },
  timeOther: { color: colors.textMuted },
  image: { width: 220, height: 160, borderRadius: 12, marginBottom: 4, backgroundColor: colors.bgInput },
  videoThumb: {
    width: 220, height: 130, borderRadius: 12,
    backgroundColor: '#000', alignItems: 'center', justifyContent: 'center',
    marginBottom: 4, overflow: 'hidden',
  },
  videoPlayBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  videoLabel: { position: 'absolute', bottom: 8, left: 10, right: 10, color: '#fff', fontSize: 12 },
  fileBlock: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, marginBottom: 4, gap: 10 },
  fileIconWrap: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  fileIconWrapOwn: { backgroundColor: 'rgba(255,255,255,0.2)' },
  fileName: { fontSize: 14, flex: 1, fontWeight: '500' },
});