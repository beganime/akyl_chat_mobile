// components/common/InAppNotificationBanner.tsx
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainStackParamList } from '../../navigation/MainStack';
import Avatar from './Avatar';
import { CloseIcon } from './Icons';
import { useColors } from '../../store/themeStore';

const IS_WEB = Platform.OS === 'web';

interface BannerData {
  title: string;
  body: string;
  chatId?: string;
  senderAvatar?: string;
}
type NavProp = NativeStackNavigationProp<MainStackParamList>;

export default function InAppNotificationBanner() {
  const navigation = useNavigation<NavProp>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [banner, setBanner] = useState<BannerData | null>(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = (data: BannerData) => {
    setBanner(data);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: !IS_WEB }),
    ]).start();
    hideTimer.current = setTimeout(hideBanner, 4000);
  };

  const hideBanner = () => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: -120, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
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
          title,
          body,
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

  const topOffset = insets.top + 8;

  return (
    <Animated.View
      style={[
        styles.container,
        { top: topOffset, transform: [{ translateY }], opacity },
      ]}
    >
      <TouchableOpacity
        style={[
          styles.inner,
          {
            backgroundColor: colors.bgModal,
            borderColor: colors.borderStrong,
          },
        ]}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <Avatar name={banner.title} uri={banner.senderAvatar} size={40} />
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {banner.title}
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={2}>
            {banner.body}
          </Text>
        </View>
        <TouchableOpacity
          onPress={hideBanner}
          style={styles.closeBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <CloseIcon size={15} color={colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 999,
  },
  inner: {
    borderRadius: 18,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  textWrap: { flex: 1 },
  title: { fontSize: 14.5, fontWeight: '700', marginBottom: 2 },
  body: { fontSize: 13, lineHeight: 17 },
  closeBtn: { padding: 2 },
});