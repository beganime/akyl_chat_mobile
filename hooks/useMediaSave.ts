// hooks/useMediaSave.ts
import { useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { toast } from '../services/toast';

export interface SaveOptions {
  albumName?: string;
}

export function useMediaSave(options: SaveOptions = {}) {
  const { albumName = 'AkylChat' } = options;
  const [saving, setSaving] = useState(false);

  const saveToGallery = useCallback(async (uri: string, filename?: string): Promise<boolean> => {
    if (Platform.OS === 'web') {
      // На вебе скачиваем через ссылку
      try {
        const a = document.createElement('a');
        a.href = uri;
        a.download = filename ?? 'media';
        a.click();
        toast.success('Загрузка началась');
        return true;
      } catch {
        toast.error('Не удалось скачать файл');
        return false;
      }
    }

    setSaving(true);
    try {
      // Проверяем разрешения
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        toast.error('Нет доступа к галерее', 'Разрешите доступ в настройках телефона');
        return false;
      }

      // Скачиваем файл если это внешний URL
      let localUri = uri;
      if (uri.startsWith('http://') || uri.startsWith('https://')) {
        const ext = filename?.split('.').pop()
          ?? (uri.includes('.mp4') || uri.includes('.mov') ? 'mp4' : 'jpg');
        const dest = `${FileSystem.cacheDirectory}akyl_${Date.now()}.${ext}`;

        toast.info('Скачивание...');
        const downloadResult = await FileSystem.downloadAsync(uri, dest);
        if (downloadResult.status !== 200) {
          toast.error('Не удалось скачать файл');
          return false;
        }
        localUri = downloadResult.uri;
      }

      // Сохраняем в MediaLibrary
      const asset = await MediaLibrary.createAssetAsync(localUri);

      // Создаём альбом
      try {
        const album = await MediaLibrary.getAlbumAsync(albumName);
        if (album) {
          await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
        } else {
          await MediaLibrary.createAlbumAsync(albumName, asset, false);
        }
      } catch {
        // Если создать альбом не получилось — файл уже в галерее
      }

      toast.success('Сохранено в галерею');
      return true;
    } catch (e: any) {
      console.error('Save to gallery error:', e);
      toast.error('Не удалось сохранить', e?.message ?? '');
      return false;
    } finally {
      setSaving(false);
    }
  }, [albumName]);

  return { saveToGallery, saving };
}