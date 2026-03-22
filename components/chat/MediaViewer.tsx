// components/chat/MediaViewer.tsx
import React, { useRef, useState } from 'react';
import {
  View, Image, Modal, TouchableOpacity, StyleSheet,
  Dimensions, ActivityIndicator, Text, Platform,
  Animated, PanResponder,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { useColors } from '../../store/themeStore';
import { toast } from '../../services/toast';
import Svg, { Path, Line } from 'react-native-svg';

const { width: SW, height: SH } = Dimensions.get('window');
const IS_WEB = Platform.OS === 'web';

function CloseIcon({ color = '#fff' }: { color?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18" stroke={color} strokeWidth="2.2" strokeLinecap="round"/>
      <Path d="M6 6L18 18" stroke={color} strokeWidth="2.2" strokeLinecap="round"/>
    </Svg>
  );
}
function DownloadIcon({ color = '#fff' }: { color?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <Path d="M7 10l5 5 5-5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <Line x1="12" y1="15" x2="12" y2="3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    </Svg>
  );
}
function ShareIcon({ color = '#fff' }: { color?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <Path d="M16 6l-4-4-4 4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <Line x1="12" y1="2" x2="12" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    </Svg>
  );
}

interface Props {
  visible: boolean;
  uri: string;
  type?: 'image' | 'video';
  filename?: string;
  onClose: () => void;
}

export default function MediaViewer({ visible, uri, type = 'image', filename, onClose }: Props) {
  const colors = useColors();
  const [saving, setSaving] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Анимации для zoom/pan
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const lastScale = useRef(1);
  const lastTX = useRef(0);
  const lastTY = useRef(0);

  // Двойной тап для zoom
  const lastTap = useRef(0);
  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      // Toggle zoom
      const toScale = lastScale.current > 1.2 ? 1 : 2.5;
      Animated.parallel([
        Animated.spring(scale, { toValue: toScale, useNativeDriver: !IS_WEB }),
        Animated.spring(translateX, { toValue: 0, useNativeDriver: !IS_WEB }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: !IS_WEB }),
      ]).start();
      lastScale.current = toScale;
      lastTX.current = 0;
      lastTY.current = 0;
    }
    lastTap.current = now;
  };

  // Свайп вниз для закрытия
  const panY = useRef(new Animated.Value(0)).current;
  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 10 && lastScale.current <= 1,
    onPanResponderMove: (_, g) => panY.setValue(g.dy),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dy) > 120) {
        onClose();
        panY.setValue(0);
      } else {
        Animated.spring(panY, { toValue: 0, useNativeDriver: !IS_WEB }).start();
      }
    },
  })).current;

  // Сохранение в галерею
  const handleSave = async () => {
    if (IS_WEB) {
      // На вебе — просто открываем ссылку
      window.open(uri, '_blank');
      return;
    }
    setSaving(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        toast.error('Нет доступа к галерее');
        return;
      }

      // Скачиваем если это внешний URL
      let localUri = uri;
      if (uri.startsWith('http')) {
        const ext = filename?.split('.').pop() ?? (type === 'video' ? 'mp4' : 'jpg');
        const dest = `${FileSystem.cacheDirectory}download_${Date.now()}.${ext}`;
        const { uri: downloaded } = await FileSystem.downloadAsync(uri, dest);
        localUri = downloaded;
      }

      const asset = await MediaLibrary.createAssetAsync(localUri);
      await MediaLibrary.createAlbumAsync('AkylChat', asset, false);
      toast.success('Сохранено в галерею');
    } catch (e) {
      console.error('Save error:', e);
      toast.error('Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  // bg opacity по свайпу
  const bgOpacity = panY.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: [0.3, 1, 0.3],
    extrapolate: 'clamp',
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: bgOpacity }]}>
        {/* Header */}
        {headerVisible && (
          <View style={styles.header}>
            <TouchableOpacity style={styles.headerBtn} onPress={onClose}>
              <CloseIcon />
            </TouchableOpacity>
            {filename && (
              <Text style={styles.headerFilename} numberOfLines={1}>{filename}</Text>
            )}
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerBtn}
                onPress={handleSave}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <DownloadIcon />
                }
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Image */}
        {type === 'image' && (
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.imageWrap,
              { transform: [{ translateY: panY }] },
            ]}
          >
            <TouchableOpacity
              onPress={() => { setHeaderVisible(v => !v); handleDoubleTap(); }}
              activeOpacity={1}
            >
              <Animated.Image
                source={{ uri }}
                style={[
                  styles.image,
                  {
                    transform: [
                      { scale },
                      { translateX },
                      { translateY },
                    ],
                  },
                ]}
                resizeMode="contain"
                onLoad={() => setImageLoaded(true)}
              />
              {!imageLoaded && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator color={colors.primary} size="large" />
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Save hint */}
        {headerVisible && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving
                ? <ActivityIndicator color="#fff" size="small" />
                : (
                  <>
                    <DownloadIcon />
                    <Text style={styles.saveBtnText}>Сохранить в галерею</Text>
                  </>
                )
              }
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingBottom: 12,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  headerBtn: {
    width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center',
  },
  headerFilename: {
    flex: 1,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 8,
    textAlign: 'center',
  },
  headerActions: { flexDirection: 'row' },

  imageWrap: {
    width: SW, height: SH,
    alignItems: 'center', justifyContent: 'center',
  },
  image: { width: SW, height: SH },
  loadingOverlay: {
    position: 'absolute',
    width: SW, height: SH,
    alignItems: 'center', justifyContent: 'center',
  },

  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingTop: 16,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});