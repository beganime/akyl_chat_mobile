// app/main/ChatScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, FlatList, StyleSheet, KeyboardAvoidingView,
  Platform, ActivityIndicator, Text, TouchableOpacity,
  SafeAreaView, Animated, Clipboard, Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { messagesApi } from '../../services/api/messages';
import { chatsApi } from '../../services/api/chats';
import { useMessagesStore } from '../../store/messagesStore';
import { useAuthStore } from '../../store/authStore';
import { Message, WSNewMessage, WSMessageAck, Chat } from '../../types';
import { generateUUID } from '../../utils/uuid';
import { useChatWebSocket } from '../../hooks/useChatWebSocket';
import { storageService, UploadProgress } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import { localDb } from '../../services/localDb';
import { queryClient } from '../../services/queryClient';
import MessageBubble from '../../components/chat/MessageBubble';
import MessageInput from '../../components/chat/MessageInput';
import DateSeparator from '../../components/chat/DateSeparator';
import ConnectionStatus from '../../components/chat/ConnectionStatus';
import AttachmentPicker from '../../components/chat/AttachmentPicker';
import UploadProgressBar from '../../components/chat/UploadProgressBar';
import Avatar from '../../components/common/Avatar';
import { MainStackParamList } from '../../navigation/MainStack';
import { useColors } from '../../store/themeStore';
import { CloseIcon, UserIcon } from '../../components/common/Icons';
import { formatLastSeen } from '../../utils/time';
import Svg, { Path, Circle } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Chat'>;
  route: RouteProp<MainStackParamList, 'Chat'>;
};

const PAGE_SIZE = 30;
const OPTIMISTIC_PREFIX = '__optimistic__';

function isDifferentDay(a: string, b: string) {
  return new Date(a).toDateString() !== new Date(b).toDateString();
}

type ListItem =
  | { type: 'message'; message: Message }
  | { type: 'separator'; date: string; key: string };

// ── Info icon ─────────────────────────────────────────────────────────────────
function InfoIcon({ size = 20, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="1.8"/>
      <Path d="M12 16v-4" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <Circle cx="12" cy="8" r="1" fill={color}/>
    </Svg>
  );
}

// ── Reply preview ─────────────────────────────────────────────────────────────
function ReplyBar({ message, onCancel, colors }: { message: Message; onCancel: () => void; colors: any }) {
  const text = message.text ?? message.content ?? (message.attachment ? '📎 Вложение' : '');
  return (
    <View style={[rStyles.bar, { backgroundColor: colors.bgCard, borderTopColor: colors.border, borderLeftColor: colors.primary }]}>
      <View style={{ flex: 1 }}>
        <Text style={[rStyles.label, { color: colors.primary }]}>
          {message.sender?.name ?? 'Ответ'}
        </Text>
        <Text style={[rStyles.text, { color: colors.textSecondary }]} numberOfLines={1}>{text}</Text>
      </View>
      <TouchableOpacity onPress={onCancel} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <CloseIcon size={17} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

// ── Context menu ──────────────────────────────────────────────────────────────
function MessageMenu({ visible, message, isOwn, onClose, onReply, onCopy, onDelete, colors }: {
  visible: boolean; message: Message | null; isOwn: boolean;
  onClose: () => void; onReply: () => void; onCopy: () => void; onDelete: () => void; colors: any;
}) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 140, useNativeDriver: !IS_WEB }),
      ]).start();
    } else {
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!visible || !message) return null;

  const actions = [
    { label: 'Ответить', icon: '↩', onPress: onReply },
    { label: 'Копировать', icon: '⎘', onPress: onCopy },
    ...(isOwn ? [{ label: 'Удалить', icon: '🗑', onPress: onDelete, danger: true }] : []),
  ];

  return (
    <TouchableOpacity style={mStyles.overlay} onPress={onClose} activeOpacity={1}>
      <Animated.View style={[
        mStyles.menu,
        { backgroundColor: colors.bgModal, borderColor: colors.borderStrong },
        { transform: [{ scale: scaleAnim }], opacity: opacityAnim },
      ]}>
        {actions.map((a, i) => (
          <TouchableOpacity
            key={a.label}
            style={[
              mStyles.item,
              i < actions.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
            ]}
            onPress={() => { a.onPress(); onClose(); }}
          >
            <Text style={mStyles.icon}>{a.icon}</Text>
            <Text style={[mStyles.label, { color: (a as any).danger ? colors.error : colors.textPrimary }]}>
              {a.label}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>
    </TouchableOpacity>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ChatScreen({ route, navigation }: Props) {
  const { chatId, title, avatarUrl } = route.params;
  const { user } = useAuthStore();
  const colors = useColors();
  const { messagesByChatId, setMessages, prependMessages, addMessage, updateMessage, removeMessage } = useMessagesStore();
  const messages = messagesByChatId[chatId] ?? [];

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [attachPickerVisible, setAttachPickerVisible] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [uploadingFilename, setUploadingFilename] = useState('');
  const [replyMessage, setReplyMessage] = useState<Message | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuMessage, setMenuMessage] = useState<Message | null>(null);
  const [menuIsOwn, setMenuIsOwn] = useState(false);
  const [chatInfo, setChatInfo] = useState<Chat | null>(null);

  const listRef = useRef<FlatList>(null);
  const skipRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { pickFromLibrary, takePhoto, recordVideo } = useMediaPicker();

  // Загружаем инфо о чате
  useEffect(() => {
    chatsApi.getChatById(chatId).then(chat => {
      setChatInfo(chat);
    }).catch(() => {});
  }, [chatId]);

  const isGroup = chatInfo?.type === 'group';
  const targetUser = chatInfo?.members?.find(m => m.id !== user?.id);

  // Кастомный заголовок
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <TouchableOpacity
          style={styles.headerTitle}
          onPress={isGroup ? () => navigation.navigate('GroupInfo', { chatId }) : undefined}
          activeOpacity={isGroup ? 0.7 : 1}
        >
          <Avatar
            uri={isGroup ? chatInfo?.avatar_url : (targetUser?.avatar_url ?? avatarUrl)}
            name={isGroup ? (chatInfo?.name ?? title) : (targetUser?.name ?? title)}
            size={34}
          />
          <View style={styles.headerTitleText}>
            <Text style={[styles.headerName, { color: colors.textPrimary }]} numberOfLines={1}>
              {isGroup ? (chatInfo?.name ?? title) : (targetUser?.name ?? title)}
            </Text>
            <Text style={[styles.headerStatus, {
              color: isGroup
                ? colors.textMuted
                : (targetUser?.is_online ? colors.online : colors.textMuted),
            }]}>
              {isGroup
                ? `${chatInfo?.members?.length ?? 0} участников`
                : targetUser?.is_online
                  ? 'в сети'
                  : formatLastSeen(targetUser?.last_seen)}
            </Text>
          </View>
        </TouchableOpacity>
      ),
      headerRight: isGroup ? () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('GroupInfo', { chatId })}
          style={styles.headerInfoBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <InfoIcon size={22} color={colors.primary} />
        </TouchableOpacity>
      ) : undefined,
      headerBackTitle: '',
    });
  }, [navigation, chatInfo, targetUser, colors, isGroup]);

  // ── WebSocket ─────────────────────────────────────────────────────────────
  const handleNewMessage = useCallback((event: WSNewMessage) => {
    const msg = event.message;
    if (msg.sender_id === user?.id) return;
    addMessage(chatId, { ...msg, status: 'delivered' });
    try { localDb.saveMessage({ ...msg, status: 'delivered' }); } catch {}
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [chatId, user?.id, addMessage]);

  const handleMessageAck = useCallback((event: WSMessageAck) => {
    updateMessage(chatId, event.local_id, { id: event.server_msg_id, created_at: event.created_at, status: 'sent' });
    try { localDb.updateMessageStatus(event.local_id, event.server_msg_id, 'sent'); } catch {}
  }, [chatId, updateMessage]);

  const { sendMessage } = useChatWebSocket(chatId, {
    onNewMessage: handleNewMessage,
    onMessageAck: handleMessageAck,
    onConnected: () => setWsConnected(true),
    onDisconnected: () => setWsConnected(false),
  });

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => { loadInitial(); }, [chatId]);

  const loadInitial = async () => {
    setIsLoadingInitial(true);
    setError(null);
    skipRef.current = 0;
    fadeAnim.setValue(0);

    try {
      const cached = localDb.getMessages(chatId, PAGE_SIZE);
      if (cached.length > 0) {
        setMessages(chatId, cached);
        setIsLoadingInitial(false);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
      }
    } catch {}

    try {
      const data = await messagesApi.getMessages(chatId, 0, PAGE_SIZE);
      const reversed = [...data].reverse();
      setMessages(chatId, reversed);
      skipRef.current = data.length;
      setHasMore(data.length === PAGE_SIZE);
      try { localDb.saveMessages(reversed); } catch {}
      queryClient.setQueryData(['messages', chatId], reversed);
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: false });
        Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: !IS_WEB }).start();
      }, 50);
    } catch {
      if (localDb.getMessages(chatId, 1).length === 0) setError('Не удалось загрузить сообщения');
      Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: !IS_WEB }).start();
    } finally {
      setIsLoadingInitial(false);
    }
  };

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const data = await messagesApi.getMessages(chatId, skipRef.current, PAGE_SIZE);
      if (data.length === 0) { setHasMore(false); return; }
      const reversed = [...data].reverse();
      prependMessages(chatId, reversed);
      skipRef.current += data.length;
      if (data.length < PAGE_SIZE) setHasMore(false);
      try { localDb.saveMessages(reversed); } catch {}
    } catch {}
    finally { setIsLoadingMore(false); }
  }, [chatId, isLoadingMore, hasMore, prependMessages]);

  // ── Send ──────────────────────────────────────────────────────────────────
  const handleSendText = useCallback(async (textValue: string) => {
    if (!user) return;
    const localId = generateUUID();
    const optimistic: Message = {
      id: `${OPTIMISTIC_PREFIX}${localId}`,
      local_id: localId,
      chat_id: chatId,
      sender_id: user.id,
      text: textValue, content: textValue,
      created_at: new Date().toISOString(),
      status: 'sending', sender: user,
    };
    addMessage(chatId, optimistic);
    setReplyMessage(null);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    const sent = sendMessage({ action: 'send_message', local_id: localId, chat_id: chatId, text: textValue });
    if (!sent) setTimeout(() => updateMessage(chatId, localId, { status: 'failed' }), 3000);
  }, [chatId, user, sendMessage, addMessage, updateMessage]);

  const handleSendAttachment = useCallback(async (uri: string, filename: string) => {
    if (!user) return;
    const localId = generateUUID();
    const isVideo = /\.(mp4|mov|avi|mkv)$/i.test(filename);
    const optimistic: Message = {
      id: `${OPTIMISTIC_PREFIX}${localId}`,
      local_id: localId,
      chat_id: chatId,
      sender_id: user.id,
      created_at: new Date().toISOString(),
      status: 'sending', sender: user,
      attachment: { type: isVideo ? 'video' : 'image', url: uri, filename },
    };
    addMessage(chatId, optimistic);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    setUploadingFilename(filename);
    setUploadProgress({ loaded: 0, total: 1, percent: 0 });

    try {
      const attachment = await storageService.uploadFile(uri, filename, p => setUploadProgress(p));
      setUploadProgress(null); setUploadingFilename('');
      sendMessage({ action: 'send_message', local_id: localId, chat_id: chatId, attachment });
      updateMessage(chatId, localId, { attachment });
    } catch {
      setUploadProgress(null); setUploadingFilename('');
      updateMessage(chatId, localId, { status: 'failed' });
    }
  }, [chatId, user, sendMessage, addMessage, updateMessage]);

  // ── Long press ────────────────────────────────────────────────────────────
  const handleLongPress = useCallback((message: Message, isOwn: boolean) => {
    setMenuMessage(message);
    setMenuIsOwn(isOwn);
    setMenuVisible(true);
  }, []);

  const handleDelete = useCallback(() => {
    if (!menuMessage) return;
    Alert.alert('Удалить сообщение', 'Это действие нельзя отменить', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить', style: 'destructive',
        onPress: () => removeMessage(chatId, menuMessage.local_id ?? menuMessage.id),
      },
    ]);
  }, [menuMessage, chatId, removeMessage]);

  const attachmentOptions = [
    { icon: 'image' as const, label: 'Галерея', onPress: async () => { const m = await pickFromLibrary('mixed'); if (m) await handleSendAttachment(m.uri, m.filename); } },
    { icon: 'camera' as const, label: 'Камера', onPress: async () => { const p = await takePhoto(); if (p) await handleSendAttachment(p.uri, p.filename); } },
    { icon: 'video' as const, label: 'Видео', onPress: async () => { const v = await recordVideo(); if (v) await handleSendAttachment(v.uri, v.filename); } },
  ];

  // ── List ──────────────────────────────────────────────────────────────────
  const listData: ListItem[] = React.useMemo(() => {
    const result: ListItem[] = [];
    messages.forEach((msg, idx) => {
      const prev = messages[idx - 1];
      if (!prev || isDifferentDay(prev.created_at, msg.created_at)) {
        result.push({ type: 'separator', date: msg.created_at, key: `sep-${msg.created_at}-${idx}` });
      }
      result.push({ type: 'message', message: msg });
    });
    return result;
  }, [messages]);

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'separator') return <DateSeparator date={item.date} />;
    const isOwn = item.message.sender_id === user?.id;
    return (
      <MessageBubble
        message={item.message}
        isOwn={isOwn}
        showSenderName={isGroup && !isOwn}
        onLongPress={() => handleLongPress(item.message, isOwn)}
      />
    );
  };

  if (isLoadingInitial && messages.length === 0) {
    return <View style={[styles.centered, { backgroundColor: colors.bg }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }
  if (error && messages.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.primary }]} onPress={loadInitial}>
          <Text style={styles.retryText}>Повторить</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ConnectionStatus isConnected={wsConnected} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <Animated.View style={[styles.flex, { opacity: fadeAnim }]}>
          <FlatList
            ref={listRef}
            data={listData}
            renderItem={renderItem}
            keyExtractor={item => item.type === 'separator' ? item.key : (item.message.local_id ?? item.message.id)}
            contentContainerStyle={styles.listContent}
            onEndReached={loadMore}
            onEndReachedThreshold={0.2}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={isLoadingMore ? <ActivityIndicator style={{ paddingVertical: 12 }} color={colors.primary} /> : null}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Нет сообщений</Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>Напишите первым!</Text>
              </View>
            }
            onLayout={() => { if (messages.length > 0) listRef.current?.scrollToEnd({ animated: false }); }}
          />
        </Animated.View>

        {uploadProgress && <UploadProgressBar percent={uploadProgress.percent} filename={uploadingFilename} />}
        {replyMessage && <ReplyBar message={replyMessage} onCancel={() => setReplyMessage(null)} colors={colors} />}
        <MessageInput onSendText={handleSendText} onAttachPress={() => setAttachPickerVisible(true)} disabled={!!uploadProgress} />
      </KeyboardAvoidingView>

      <AttachmentPicker visible={attachPickerVisible} onClose={() => setAttachPickerVisible(false)} options={attachmentOptions} />
      <MessageMenu
        visible={menuVisible} message={menuMessage} isOwn={menuIsOwn}
        onClose={() => setMenuVisible(false)}
        onReply={() => menuMessage && setReplyMessage(menuMessage)}
        onCopy={() => { const t = menuMessage?.text ?? menuMessage?.content ?? ''; if (t) Clipboard.setString(t); }}
        onDelete={handleDelete}
        colors={colors}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  listContent: { paddingVertical: 8, paddingBottom: 4 },
  emptyWrap: { flex: 1, alignItems: 'center', paddingTop: 100, gap: 8 },
  emptyText: { fontSize: 17, fontWeight: '600' },
  emptySub: { fontSize: 14 },
  errorText: { fontSize: 16 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 220 },
  headerTitleText: { flex: 1 },
  headerName: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  headerStatus: { fontSize: 12, marginTop: 1 },
  headerInfoBtn: { marginRight: 4 },
});

const rStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderLeftWidth: 3, gap: 10,
  },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  text: { fontSize: 14 },
});

const mStyles = StyleSheet.create({
  overlay: {
    position: 'absolute', inset: 0,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center', justifyContent: 'center', zIndex: 999,
  },
  menu: {
    width: 220, borderRadius: 18, borderWidth: 1, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 16,
  },
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 18, paddingVertical: 15, gap: 12,
  },
  icon: { fontSize: 18, width: 24, textAlign: 'center' },
  label: { fontSize: 16, fontWeight: '500' },
});