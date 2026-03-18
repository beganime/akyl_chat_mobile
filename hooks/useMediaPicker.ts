import { useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export interface PickedMedia {
  uri: string;
  filename: string;
  type: 'image' | 'video';
  width?: number;
  height?: number;
  duration?: number; // миллисекунды, только для видео
  fileSize?: number;
}

// Нормализуем имя файла из URI
function extractFilename(uri: string, type: 'image' | 'video'): string {
  const parts = uri.split('/');
  const last = parts[parts.length - 1];
  // Если имя уже есть с расширением — используем его
  if (last && last.includes('.')) return last;
  // Иначе генерируем
  const ts = Date.now();
  return type === 'image' ? `photo_${ts}.jpg` : `video_${ts}.mp4`;
}

export function useMediaPicker() {
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return true;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Нет доступа',
        'Разрешите доступ к медиатеке в настройках телефона.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  }, []);

  const requestCameraPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return true;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Нет доступа к камере',
        'Разрешите доступ к камере в настройках телефона.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  }, []);

  // Выбор фото/видео из галереи
  const pickFromLibrary = useCallback(async (
    mediaType: 'image' | 'video' | 'mixed' = 'mixed'
  ): Promise<PickedMedia | null> => {
    const hasPermission = await requestPermission();
    if (!hasPermission) return null;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes:
        mediaType === 'image'
          ? ImagePicker.MediaTypeOptions.Images
          : mediaType === 'video'
          ? ImagePicker.MediaTypeOptions.Videos
          : ImagePicker.MediaTypeOptions.All,
      quality: 0.85,
      videoMaxDuration: 120, // 2 минуты максимум
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) return null;

    const asset = result.assets[0];
    const type = asset.type === 'video' ? 'video' : 'image';

    return {
      uri: asset.uri,
      filename: extractFilename(asset.uri, type),
      type,
      width: asset.width,
      height: asset.height,
      duration: asset.duration ?? undefined,
      fileSize: asset.fileSize ?? undefined,
    };
  }, [requestPermission]);

  // Съёмка фото камерой
  const takePhoto = useCallback(async (): Promise<PickedMedia | null> => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return null;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) return null;

    const asset = result.assets[0];
    return {
      uri: asset.uri,
      filename: extractFilename(asset.uri, 'image'),
      type: 'image',
      width: asset.width,
      height: asset.height,
      fileSize: asset.fileSize ?? undefined,
    };
  }, [requestCameraPermission]);

  // Съёмка видео камерой
  const recordVideo = useCallback(async (): Promise<PickedMedia | null> => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return null;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      videoMaxDuration: 120,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) return null;

    const asset = result.assets[0];
    return {
      uri: asset.uri,
      filename: extractFilename(asset.uri, 'video'),
      type: 'video',
      duration: asset.duration ?? undefined,
      fileSize: asset.fileSize ?? undefined,
    };
  }, [requestCameraPermission]);

  return { pickFromLibrary, takePhoto, recordVideo };
}