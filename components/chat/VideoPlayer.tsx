// components/chat/VideoPlayer.tsx
import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Animated, Platform, Dimensions,
  Modal,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { useColors } from '../../store/themeStore';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';
const { width: SW, height: SH } = Dimensions.get('window');

// ── Иконки ────────────────────────────────────────────────────────────────────
function PlayIcon({ size = 32, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 3L19 12L5 21V3Z" fill={color}/>
    </Svg>
  );
}
function PauseIcon({ size = 32, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="6" y="4" width="4" height="16" rx="1" fill={color}/>
      <Rect x="14" y="4" width="4" height="16" rx="1" fill={color}/>
    </Svg>
  );
}
function FullscreenIcon({ size = 20, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8 3H5a2 2 0 0 0-2 2v3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M21 8V5a2 2 0 0 0-2-2h-3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M3 16v3a2 2 0 0 0 2 2h3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M16 21h3a2 2 0 0 0 2-2v-3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    </Svg>
  );
}
function ExitFullscreenIcon({ size = 20, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8 3v3a2 2 0 0 1-2 2H3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M21 8h-3a2 2 0 0 1-2-2V3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M3 16h3a2 2 0 0 1 2 2v3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <Path d="M16 21v-3a2 2 0 0 1 2-2h3" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    </Svg>
  );
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ── Progress bar ───────────────────────────────────────────────────────────────
function ProgressBar({
  progress, colors, onSeek,
}: {
  progress: number;
  colors: any;
  onSeek: (ratio: number) => void;
}) {
  const barRef = useRef<View>(null);

  const handlePress = (e: any) => {
    if (!barRef.current) return;
    barRef.current.measure((_x, _y, width) => {
      const ratio = Math.min(Math.max(e.nativeEvent.locationX / width, 0), 1);
      onSeek(ratio);
    });
  };

  return (
    <TouchableOpacity
      ref={barRef as any}
      onPress={handlePress}
      style={styles.progressTouch}
      activeOpacity={1}
    >
      <View style={[styles.progressTrack, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
        <View style={[
          styles.progressFill,
          { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: colors.primary },
        ]}/>
        <View style={[
          styles.progressThumb,
          { left: `${Math.min(progress * 100, 100)}%`, backgroundColor: colors.primary },
        ]}/>
      </View>
    </TouchableOpacity>
  );
}

// ── Основной компонент ────────────────────────────────────────────────────────
interface VideoPlayerProps {
  uri: string;
  width?: number;
  height?: number;
  filename?: string;
  autoPlay?: boolean;
}

export default function VideoPlayer({
  uri, width = SW * 0.62, height, filename, autoPlay = false,
}: VideoPlayerProps) {
  const colors = useColors();
  const videoRef = useRef<Video>(null);
  const fsVideoRef = useRef<Video>(null);

  const [status, setStatus] = useState<{
    isLoaded: boolean;
    isPlaying: boolean;
    positionMs: number;
    durationMs: number;
    isBuffering: boolean;
  }>({ isLoaded: false, isPlaying: false, positionMs: 0, durationMs: 0, isBuffering: false });

  const [controlsVisible, setControlsVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const videoHeight = height ?? width * 0.5625; // 16:9

  // Обработка статуса воспроизведения
  const handleStatus = useCallback((s: AVPlaybackStatus) => {
    if (!s.isLoaded) return;
    setStatus({
      isLoaded: true,
      isPlaying: s.isPlaying,
      positionMs: s.positionMillis,
      durationMs: s.durationMillis ?? 0,
      isBuffering: s.isBuffering,
    });
  }, []);

  // Показать/скрыть контролы с автоскрытием
  const showControls = useCallback(() => {
    setControlsVisible(true);
    Animated.timing(controlsOpacity, { toValue: 1, duration: 150, useNativeDriver: !IS_WEB }).start();
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (status.isPlaying) {
      hideTimer.current = setTimeout(() => {
        Animated.timing(controlsOpacity, { toValue: 0, duration: 400, useNativeDriver: !IS_WEB }).start(() => {
          setControlsVisible(false);
        });
      }, 2500);
    }
  }, [status.isPlaying]);

  const togglePlay = useCallback(async () => {
    const ref = fullscreen ? fsVideoRef : videoRef;
    if (!ref.current) return;
    if (status.isPlaying) {
      await ref.current.pauseAsync();
    } else {
      // Если закончилось — перемотать в начало
      if (status.positionMs >= status.durationMs - 100 && status.durationMs > 0) {
        await ref.current.setPositionAsync(0);
      }
      await ref.current.playAsync();
    }
    showControls();
  }, [status, fullscreen, showControls]);

  const handleSeek = useCallback(async (ratio: number) => {
    const ref = fullscreen ? fsVideoRef : videoRef;
    if (!ref.current || !status.durationMs) return;
    await ref.current.setPositionAsync(ratio * status.durationMs);
    showControls();
  }, [status.durationMs, fullscreen, showControls]);

  const progress = status.durationMs > 0 ? status.positionMs / status.durationMs : 0;

  // ── Controls overlay ────────────────────────────────────────────────────────
  const Controls = ({ isFS = false }: { isFS?: boolean }) => (
    <Animated.View style={[styles.controls, { opacity: controlsOpacity }]}>
      {/* Gradient overlay */}
      <View style={styles.gradient} />

      {/* Center play/pause */}
      <TouchableOpacity
        style={styles.playBtn}
        onPress={togglePlay}
        activeOpacity={0.8}
      >
        {status.isBuffering
          ? <ActivityIndicator color="#fff" size="large" />
          : status.isPlaying
            ? <PauseIcon size={36} />
            : <PlayIcon size={36} />
        }
      </TouchableOpacity>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <ProgressBar progress={progress} colors={colors} onSeek={handleSeek} />
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>
            {formatTime(status.positionMs)} / {formatTime(status.durationMs)}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setFullscreen(!isFS);
              showControls();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {isFS
              ? <ExitFullscreenIcon size={18} />
              : <FullscreenIcon size={18} />
            }
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  // ── Inline player ───────────────────────────────────────────────────────────
  const InlinePlayer = (
    <TouchableOpacity
      style={[styles.container, { width, height: videoHeight, backgroundColor: '#000', borderRadius: 14 }]}
      onPress={showControls}
      activeOpacity={1}
    >
      <Video
        ref={videoRef}
        source={{ uri }}
        style={styles.video}
        resizeMode={ResizeMode.CONTAIN}
        shouldPlay={autoPlay}
        isLooping={false}
        onPlaybackStatusUpdate={handleStatus}
        useNativeControls={false}
      />
      {(!status.isLoaded || status.isBuffering) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      )}
      {controlsVisible && <Controls />}
    </TouchableOpacity>
  );

  // ── Fullscreen modal ────────────────────────────────────────────────────────
  const FullscreenModal = (
    <Modal
      visible={fullscreen}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setFullscreen(false)}
    >
      <View style={styles.fsContainer}>
        <TouchableOpacity style={styles.fsVideoWrap} onPress={showControls} activeOpacity={1}>
          <Video
            ref={fsVideoRef}
            source={{ uri }}
            style={styles.fsVideo}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={status.isPlaying}
            positionMillis={status.positionMs}
            isLooping={false}
            onPlaybackStatusUpdate={handleStatus}
            useNativeControls={false}
          />
          {controlsVisible && <Controls isFS />}
        </TouchableOpacity>
      </View>
    </Modal>
  );

  return (
    <>
      {InlinePlayer}
      {FullscreenModal}
    </>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', position: 'relative' },
  video: { ...StyleSheet.absoluteFillObject },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  controls: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  playBtn: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)',
  },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 12, paddingBottom: 10,
  },
  progressTouch: { paddingVertical: 8 },
  progressTrack: {
    height: 3, borderRadius: 2, overflow: 'visible', position: 'relative',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  progressThumb: {
    position: 'absolute', top: -4,
    width: 11, height: 11, borderRadius: 5.5,
    marginLeft: -5.5,
  },
  timeRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 4,
  },
  timeText: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },

  // Fullscreen
  fsContainer: {
    flex: 1, backgroundColor: '#000',
    alignItems: 'center', justifyContent: 'center',
  },
  fsVideoWrap: { width: SW, height: SH, position: 'relative' },
  fsVideo: { width: SW, height: SH },
});