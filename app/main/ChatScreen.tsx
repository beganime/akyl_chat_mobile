// app/main/ChatScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, FlatList, StyleSheet, KeyboardAvoidingView,
  Platform, ActivityIndicator, Text, TouchableOpacity,
  SafeAreaView, Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { messagesApi } from '../../services/api/messages';
import { useMessagesStore } from '../../store/messagesStore';
import { useAuthStore } from '../../store/authStore';
import { Message, WSNewMessage, WSMessageAck, WSSendMessage } from '../../types';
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
import { MainStackParamList } from '../../navigation/MainStack';
import { useColors } from '../../store/themeStore';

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

export default function ChatScreen({ route, navigation }: Props) {
  const { chatId } = route.params;
  const { user } = useAuthStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messagesByChatId, setMessages, prependMessages, addMessage, updateMessage } = useMessagesStore();
  const messages = messagesByChatId[chatId] ?? [];

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [attachPickerVisible, setAttachPickerVisible] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [uploadingFilename, setUploadingFilename] = useState('');

  const listRef = useRef<FlatList>(null);
  const skipRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const { pickFromLibrary, takePhoto, recordVideo } = useMediaPicker();

  // ── WebSocket ─────────────────────────────────────────────────────────────
  const handleNewMessage = useCallback((event: WSNewMessage) => {
    const msg = event.message;
    if (msg.sender_id === user?.id) return;
    const withStatus: Message = { ...msg, status: 'delivered' };
    addMessage(chatId, withStatus);
    try { localDb.saveMessage(withStatus); } catch {}
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [chatId, user?.id, addMessage]);

  const handleMessageAck = useCallback((event: WSMessageAck) => {
    updateMessage(chatId, event.local_id, {
      id: event.server_msg_id, created_at: event.created_at, status: 'sent',
    });
    try { localDb.updateMessageStatus(event.local_id, event.server_msg_id, 'sent'); } catch {}
  }, [chatId, updateMessage]);

  const { sendMessage } = useChatWebSocket(chatId, {
    onNewMessage: handleNewMessage,
    onMessageAck: handleMessageAck,
    onConnected: () => setWsConnected(true),
    onDisconnected: () => setWsConnected(false),
  });

  // ── Load: cache-first ────────────────────────────────────────────────────
  useEffect(() => { loadInitial(); }, [chatId]);

  const loadInitial = async () => {
    setIsLoadingInitial(true);
    setError(null);
    skipRef.current = 0;
    fadeAnim.setValue(0);

    // 1. Мгновенно показываем кэш из SQLite
    try {
      const cached = localDb.getMessages(chatId, PAGE_SIZE);
      if (cached.length > 0) {
        setMessages(chatId, cached);
        setIsLoadingInitial(false);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
      }
    } catch {}

    // 2. Проверяем React Query кэш
    const rqCached = queryClient.getQueryData<Message[]>(['messages', chatId]);
    if (rqCached && localDb.isChatFresh(chatId, 30_000)) {
      setMessages(chatId, rqCached);
      setIsLoadingInitial(false);
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: !IS_WEB }).start();
      return;
    }

    // 3. Фетчим с сервера
    try {
      const data = await messagesApi.getMessages(chatId, 0, PAGE_SIZE);
      const reversed = [...data].reverse();
      setMessages(chatId, reversed);
      skipRef.current = data.length;
      setHasMore(data.length === PAGE_SIZE);
      // Сохраняем в оба кэша
      try { localDb.saveMessages(reversed); } catch {}
      localDb.setChatLastFetch(chatId);
      queryClient.setQueryData(['messages', chatId], reversed);

      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: false });
        Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: !IS_WEB }).start();
      }, 50);
    } catch {
      const cached = localDb.getMessages(chatId, PAGE_SIZE);
      if (cached.length === 0) setError('Не удалось загрузить сообщения');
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

  // ── Send text ──────────────────────────────────────────────────────────────
  const handleSendText = useCallback(async (textValue: string) => {
    if (!user) return;
    const localId = generateUUID();
    const now = new Date().toISOString();
    const optimistic: Message = {
      id: `${OPTIMISTIC_PREFIX}${localId}`, local_id: localId,
      chat_id: chatId, sender_id: user.id,
      text: textValue, content: textValue,
      created_at: now, status: 'sending', sender: user,
    };
    addMessage(chatId, optimistic);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

    const sent = sendMessage({ action: 'send_message', local_id: localId, chat_id: chatId, text: textValue });
    if (!sent) {
      setTimeout(() => updateMessage(chatId, localId, { status: 'failed' }), 3000);
    }
  }, [chatId, user, sendMessage, addMessage, updateMessage]);

  // ── Send attachment ────────────────────────────────────────────────────────
  const handleSendAttachment = useCallback(async (uri: string, filename: string) => {
    if (!user) return;
    const localId = generateUUID();
    const now = new Date().toISOString();
    const isVideo = /\.(mp4|mov|avi|mkv)$/i.test(filename);
    const optimistic: Message = {
      id: `${OPTIMISTIC_PREFIX}${localId}`, local_id: localId,
      chat_id: chatId, sender_id: user.id,
      created_at: now, status: 'sending', sender: user,
      attachment: { type: isVideo ? 'video' : 'image', url: uri, filename },
    };
    addMessage(chatId, optimistic);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

    setUploadingFilename(filename);
    setUploadProgress({ loaded: 0, total: 1, percent: 0 });

    try {
      const attachment = await storageService.uploadFile(uri, filename, p => setUploadProgress(p));
      setUploadProgress(null); setUploadingFilename('');
      const sent = sendMessage({ action: 'send_message', local_id: localId, chat_id: chatId, attachment });
      if (!sent) {
        try {
          const s = await messagesApi.sendMessage(chatId, { attachment });
          updateMessage(chatId, localId, { id: s.id, created_at: s.created_at, status: 'sent', attachment });
        } catch { updateMessage(chatId, localId, { status: 'failed' }); }
      } else {
        updateMessage(chatId, localId, { attachment });
      }
    } catch {
      setUploadProgress(null); setUploadingFilename('');
      updateMessage(chatId, localId, { status: 'failed' });
    }
  }, [chatId, user, sendMessage, addMessage, updateMessage]);

  const attachmentOptions = [
    { icon: 'image' as const, label: 'Галерея', onPress: async () => { const m = await pickFromLibrary('mixed'); if (m) await handleSendAttachment(m.uri, m.filename); } },
    { icon: 'camera' as const, label: 'Камера', onPress: async () => { const p = await takePhoto(); if (p) await handleSendAttachment(p.uri, p.filename); } },
    { icon: 'video' as const, label: 'Видео', onPress: async () => { const v = await recordVideo(); if (v) await handleSendAttachment(v.uri, v.filename); } },
  ];

  const listData: ListItem[] = React.useMemo(() => {
    const result: ListItem[] = [];
    messages.forEach((msg, idx) => {
      const prev = messages[idx - 1];
      if (!prev || isDifferentDay(prev.created_at, msg.created_at)) {
        result.push({ type: 'separator', date: msg.created_at, key: `sep-${msg.created_at}` });
      }
      result.push({ type: 'message', message: msg });
    });
    return result;
  }, [messages]);

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'separator') return <DateSeparator date={item.date} />;
    return <MessageBubble message={item.message} isOwn={item.message.sender_id === user?.id} />;
  };

  const keyExtractor = (item: ListItem) =>
    item.type === 'separator' ? item.key : (item.message.local_id ?? item.message.id);

  if (isLoadingInitial && messages.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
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
        <View style={[styles.chatBg, { backgroundColor: colors.bg }]}>
          <Animated.View style={[styles.flex, { opacity: fadeAnim }]}>
            <FlatList
              ref={listRef}
              data={listData}
              renderItem={renderItem}
              keyExtractor={keyExtractor}
              contentContainerStyle={styles.listContent}
              onEndReached={loadMore}
              onEndReachedThreshold={0.2}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={isLoadingMore
                ? <ActivityIndicator style={{ paddingVertical: 12 }} color={colors.primary} />
                : null}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Нет сообщений</Text>
                  <Text style={[styles.emptySubtext, { color: colors.textMuted }]}>Напишите первым!</Text>
                </View>
              }
              onLayout={() => {
                if (messages.length > 0) listRef.current?.scrollToEnd({ animated: false });
              }}
            />
          </Animated.View>
        </View>

        {uploadProgress && (
          <UploadProgressBar percent={uploadProgress.percent} filename={uploadingFilename} />
        )}
        <MessageInput
          onSendText={handleSendText}
          onAttachPress={() => setAttachPickerVisible(true)}
          disabled={!!uploadProgress}
        />
      </KeyboardAvoidingView>

      <AttachmentPicker
        visible={attachPickerVisible}
        onClose={() => setAttachPickerVisible(false)}
        options={attachmentOptions}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  chatBg: { flex: 1, position: 'relative', overflow: 'hidden' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  listContent: { paddingVertical: 8, paddingBottom: 4 },
  emptyWrap: { flex: 1, alignItems: 'center', paddingTop: 100, gap: 8 },
  emptyText: { fontSize: 17, fontWeight: '600' },
  emptySubtext: { fontSize: 14 },
  errorText: { fontSize: 16 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
});