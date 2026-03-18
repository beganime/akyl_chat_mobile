import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, FlatList, StyleSheet, KeyboardAvoidingView,
  Platform, ActivityIndicator, Text, TouchableOpacity,
  SafeAreaView,
} from 'react-native';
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
import MessageBubble from '../../components/chat/MessageBubble';
import MessageInput from '../../components/chat/MessageInput';
import DateSeparator from '../../components/chat/DateSeparator';
import ConnectionStatus from '../../components/chat/ConnectionStatus';
import AttachmentPicker from '../../components/chat/AttachmentPicker';
import UploadProgressBar from '../../components/chat/UploadProgressBar';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Chat'>;
  route: RouteProp<MainStackParamList, 'Chat'>;
};

const PAGE_SIZE = 30;
const OPTIMISTIC_ID = '__optimistic__'; // временный id для оптимистичных сообщений

function isDifferentDay(a: string, b: string): boolean {
  return new Date(a).toDateString() !== new Date(b).toDateString();
}

type ListItem =
  | { type: 'message'; message: Message }
  | { type: 'separator'; date: string; key: string };

export default function ChatScreen({ route }: Props) {
  const { chatId } = route.params;
  const { user } = useAuthStore();
  const {
    messagesByChatId,
    setMessages,
    prependMessages,
    addMessage,
    updateMessage,
  } = useMessagesStore();

  const messages = messagesByChatId[chatId] ?? [];

  // ─── Состояния ────────────────────────────────────────────────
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

  const { pickFromLibrary, takePhoto, recordVideo } = useMediaPicker();

  // ─── WebSocket ────────────────────────────────────────────────
  const handleNewMessage = useCallback(
    (event: WSNewMessage) => {
      const msg = event.message;
      if (msg.sender_id === user?.id) return;
      const withStatus: Message = { ...msg, status: 'delivered' };
      addMessage(chatId, withStatus);
      try { localDb.saveMessage(withStatus); } catch {}
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    },
    [chatId, user?.id, addMessage]
  );

  const handleMessageAck = useCallback(
    (event: WSMessageAck) => {
      // server_msg_id уже string
      updateMessage(chatId, event.local_id, {
        id: event.server_msg_id,
        created_at: event.created_at,
        status: 'sent',
      });
      try {
        localDb.updateMessageStatus(
          event.local_id,
          event.server_msg_id,
          'sent'
        );
      } catch {}
    },
    [chatId, updateMessage]
  );

  const { sendMessage } = useChatWebSocket(chatId, {
    onNewMessage: handleNewMessage,
    onMessageAck: handleMessageAck,
    onConnected: () => setWsConnected(true),
    onDisconnected: () => setWsConnected(false),
  });

  // ─── Загрузка истории ─────────────────────────────────────────
  useEffect(() => {
    loadInitial();
  }, [chatId]);

  const loadInitial = async () => {
    setIsLoadingInitial(true);
    setError(null);
    skipRef.current = 0;

    // 1. Сначала показываем кэш из БД — мгновенно
    try {
      const cached = localDb.getMessages(chatId, PAGE_SIZE);
      if (cached.length > 0) {
        setMessages(chatId, cached);
        setIsLoadingInitial(false);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
      }
    } catch {}

    // 2. Грузим свежие с сервера
    try {
      const data = await messagesApi.getMessages(chatId, 0, PAGE_SIZE);
      const reversed = [...data].reverse();
      setMessages(chatId, reversed);
      skipRef.current = data.length;
      setHasMore(data.length === PAGE_SIZE);
      try { localDb.saveMessages(reversed); } catch {}
      setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
    } catch {
      const cached = localDb.getMessages(chatId, PAGE_SIZE);
      if (cached.length === 0) {
        setError('Не удалось загрузить сообщения');
      }
    } finally {
      setIsLoadingInitial(false);
    }
  };

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const data = await messagesApi.getMessages(
        chatId, skipRef.current, PAGE_SIZE
      );
      if (data.length === 0) { setHasMore(false); return; }
      const reversed = [...data].reverse();
      prependMessages(chatId, reversed);
      skipRef.current += data.length;
      if (data.length < PAGE_SIZE) setHasMore(false);
      try { localDb.saveMessages(reversed); } catch {}
    } catch {
      // тихая ошибка пагинации
    } finally {
      setIsLoadingMore(false);
    }
  }, [chatId, isLoadingMore, hasMore, prependMessages]);

  // ─── Отправка текста ──────────────────────────────────────────
  const handleSendText = useCallback(
    async (textValue: string) => {
      if (!user) return;

      const localId = generateUUID();
      const now = new Date().toISOString();

      // id оптимистичного сообщения — строка-заглушка
      const optimistic: Message = {
        id: `${OPTIMISTIC_ID}_${localId}`,   // string, не -1
        local_id: localId,
        chat_id: chatId,
        sender_id: user.id,
        text: textValue,
        content: textValue,
        created_at: now,
        status: 'sending',
        sender: user,
      };
      addMessage(chatId, optimistic);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

      // WSSendMessage использует text (не content)
      const wsPayload: WSSendMessage = {
        action: 'send_message',
        local_id: localId,
        chat_id: chatId,
        text: textValue,
      };

      const sentViaWS = sendMessage(wsPayload);

      if (!sentViaWS) {
        // Fallback на HTTP
        try {
          const sent = await messagesApi.sendMessage(chatId, { text: textValue });
          updateMessage(chatId, localId, {
            id: sent.id,
            created_at: sent.created_at,
            status: 'sent',
          });
          try {
            localDb.saveMessage({
              ...optimistic,
              id: sent.id,
              status: 'sent',
            });
          } catch {}
        } catch {
          updateMessage(chatId, localId, { status: 'failed' });
        }
      }
    },
    [chatId, user, sendMessage, addMessage, updateMessage]
  );

  // ─── Отправка вложения ────────────────────────────────────────
  const handleSendAttachment = useCallback(
    async (uri: string, filename: string) => {
      if (!user) return;

      const localId = generateUUID();
      const now = new Date().toISOString();
      const isVideo = /\.(mp4|mov|avi|mkv)$/i.test(filename);

      const optimistic: Message = {
        id: `${OPTIMISTIC_ID}_${localId}`,   // string заглушка
        local_id: localId,
        chat_id: chatId,
        sender_id: user.id,
        created_at: now,
        status: 'sending',
        sender: user,
        attachment: {
          type: isVideo ? 'video' : 'image',
          url: uri,
          filename,
        },
      };
      addMessage(chatId, optimistic);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

      setUploadingFilename(filename);
      setUploadProgress({ loaded: 0, total: 1, percent: 0 });

      try {
        const attachment = await storageService.uploadFile(
          uri, filename, (progress) => setUploadProgress(progress)
        );

        setUploadProgress(null);
        setUploadingFilename('');

        const wsPayload: WSSendMessage = {
          action: 'send_message',
          local_id: localId,
          chat_id: chatId,
          attachment,
        };

        const sentViaWS = sendMessage(wsPayload);

        if (!sentViaWS) {
          const sent = await messagesApi.sendMessage(chatId, { attachment });
          updateMessage(chatId, localId, {
            id: sent.id,
            created_at: sent.created_at,
            status: 'sent',
            attachment,
          });
          try {
            localDb.saveMessage({
              ...optimistic,
              id: sent.id,
              status: 'sent',
              attachment,
            });
          } catch {}
        } else {
          updateMessage(chatId, localId, { attachment });
        }
      } catch {
        setUploadProgress(null);
        setUploadingFilename('');
        updateMessage(chatId, localId, { status: 'failed' });
      }
    },
    [chatId, user, sendMessage, addMessage, updateMessage]
  );

  // ─── Варианты вложений ────────────────────────────────────────
  const attachmentOptions = [
    {
      icon: '🖼️',
      label: 'Галерея',
      onPress: async () => {
        const media = await pickFromLibrary('mixed');
        if (media) await handleSendAttachment(media.uri, media.filename);
      },
    },
    {
      icon: '📷',
      label: 'Камера',
      onPress: async () => {
        const photo = await takePhoto();
        if (photo) await handleSendAttachment(photo.uri, photo.filename);
      },
    },
    {
      icon: '🎥',
      label: 'Видео',
      onPress: async () => {
        const video = await recordVideo();
        if (video) await handleSendAttachment(video.uri, video.filename);
      },
    },
  ];

  // ─── Список с разделителями дат ───────────────────────────────
  const listData: ListItem[] = React.useMemo(() => {
    const result: ListItem[] = [];
    messages.forEach((msg, idx) => {
      const prev = messages[idx - 1];
      if (!prev || isDifferentDay(prev.created_at, msg.created_at)) {
        result.push({
          type: 'separator',
          date: msg.created_at,
          key: `sep-${msg.created_at}`,
        });
      }
      result.push({ type: 'message', message: msg });
    });
    return result;
  }, [messages]);

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'separator') return <DateSeparator date={item.date} />;
    return (
      <MessageBubble
        message={item.message}
        isOwn={item.message.sender_id === user?.id}
      />
    );
  };

  const keyExtractor = (item: ListItem) =>
    item.type === 'separator'
      ? item.key
      : item.message.local_id ?? item.message.id;

  // ─── Экраны загрузки / ошибки ─────────────────────────────────
  if (isLoadingInitial && messages.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4a90e2" />
      </View>
    );
  }

  if (error && messages.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadInitial}>
          <Text style={styles.retryText}>Повторить</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Основной рендер ──────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <ConnectionStatus isConnected={wsConnected} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={listRef}
          data={listData}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          onEndReached={loadMore}
          onEndReachedThreshold={0.2}
          ListHeaderComponent={
            isLoadingMore ? (
              <ActivityIndicator
                style={{ paddingVertical: 12 }}
                color="#4a90e2"
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                Нет сообщений. Напишите первым! 👋
              </Text>
            </View>
          }
          onLayout={() => {
            if (messages.length > 0) {
              listRef.current?.scrollToEnd({ animated: false });
            }
          }}
        />

        {uploadProgress && (
          <UploadProgressBar
            percent={uploadProgress.percent}
            filename={uploadingFilename}
          />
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

import { colors } from '../../constants/theme';

// Замени styles:
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  listContent: { paddingVertical: 8 },
  emptyWrap: { flex: 1, alignItems: 'center', paddingTop: 80 },
  emptyText: { color: colors.textMuted, fontSize: 15, textAlign: 'center', paddingHorizontal: 32 },
  errorText: { fontSize: 16, color: colors.error, marginBottom: 12 },
  retryBtn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
});