import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';
import Avatar from './Avatar';
import { colors, radius } from '../../constants/theme';
import { CloseIcon } from './Icons';

const IS_WEB = Platform.OS === 'web';

interface BannerData { title: string; body: string; chatId?: string; senderAvatar?: string; }
type NavProp = NativeStackNavigationProp<MainStackParamList>;

export default function InAppNotificationBanner() {
  const navigation = useNavigation<NavProp>();
  const [banner, setBanner] = useState<BannerData | null>(null);
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = (data: BannerData) => {
    setBanner(data);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: !IS_WEB }),
    ]).start();
    hideTimer.current = setTimeout(hideBanner, 4000);
  };

  const hideBanner = () => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: -100, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: !IS_WEB }),
    ]).start(() => setBanner(null));
  };

  const handlePress = () => {
    hideBanner();
    if (banner?.chatId) {
      navigation.navigate('Chat', { chatId: banner.chatId, title: banner.title });
    }
  };

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      if (title && body) {
        showBanner({
          title, body,
          chatId: data?.chat_id ? String(data.chat_id) : undefined,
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
    <Animated.View style={[styles.container, { transform: [{ translateY }], opacity }]}>
      <TouchableOpacity style={styles.inner} onPress={handlePress} activeOpacity={0.92}>
        <Avatar name={banner.title} uri={banner.senderAvatar} size={40} />
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>{banner.title}</Text>
          <Text style={styles.body} numberOfLines={2}>{banner.body}</Text>
        </View>
        <TouchableOpacity onPress={hideBanner} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <CloseIcon size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 12,
    left: 12, right: 12, zIndex: 999,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 12,
  },
  inner: {
    backgroundColor: '#1C1C2E', borderRadius: radius.lg,
    padding: 14, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border, gap: 12,
  },
  textWrap: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
  body: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  closeBtn: { padding: 2 },
});