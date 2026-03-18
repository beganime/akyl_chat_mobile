import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';
import Avatar from './Avatar';

// chatId теперь string
interface BannerData {
  title: string;
  body: string;
  chatId?: string;
  senderAvatar?: string;
}

type NavProp = NativeStackNavigationProp<MainStackParamList>;

export default function InAppNotificationBanner() {
  const navigation = useNavigation<NavProp>();
  const [banner, setBanner] = useState<BannerData | null>(null);
  const translateY = useRef(new Animated.Value(-100)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = (data: BannerData) => {
    setBanner(data);
    if (hideTimer.current) clearTimeout(hideTimer.current);

    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();

    hideTimer.current = setTimeout(hideBanner, 4000);
  };

  const hideBanner = () => {
    Animated.timing(translateY, {
      toValue: -100,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setBanner(null));
  };

  const handlePress = () => {
    hideBanner();
    if (banner?.chatId) {
      navigation.navigate('Chat', {
        chatId: banner.chatId,  // string — без Number()
        title: banner.title,
      });
    }
  };

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      if (title && body) {
        showBanner({
          title,
          body,
          chatId: data?.chat_id ? String(data.chat_id) : undefined,  // String()
          senderAvatar: data?.avatar_url as string | undefined,
        });
      }
    });

    return () => {
      sub.remove();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  if (!banner) return null;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
      <TouchableOpacity
        style={styles.inner}
        onPress={handlePress}
        activeOpacity={0.95}
      >
        <Avatar name={banner.title} uri={banner.senderAvatar} size={40} />
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>{banner.title}</Text>
          <Text style={styles.body} numberOfLines={2}>{banner.body}</Text>
        </View>
        <TouchableOpacity onPress={hideBanner} style={styles.closeBtn}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 10,
    left: 12, right: 12,
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  inner: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textWrap: { flex: 1, marginHorizontal: 10 },
  title: { fontSize: 15, fontWeight: '700', color: '#1a1a2e', marginBottom: 2 },
  body: { fontSize: 13, color: '#555', lineHeight: 18 },
  closeBtn: { padding: 4 },
  closeText: { fontSize: 14, color: '#999' },
});