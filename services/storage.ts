// services/storage.ts
import { Platform } from 'react-native';
import apiClient from './api/client';
import { Attachment } from '../types';

interface PresignedUrlResponse {
  upload_url: string;
  file_url: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    gif: 'image/gif', webp: 'image/webp',
    mp4: 'video/mp4', mov: 'video/quicktime', avi: 'video/x-msvideo',
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return map[ext] ?? 'application/octet-stream';
}

function getAttachmentType(filename: string): Attachment['type'] {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
  if (['mp4', 'mov', 'avi', 'mkv'].includes(ext)) return 'video';
  return 'file';
}

// Нативная загрузка через FileSystem + fetch
async function uploadNative(
  uploadUrl: string,
  fileUri: string,
  mimeType: string,
  onProgress?: (p: UploadProgress) => void,
): Promise<void> {
  // Читаем файл как base64
  const FileSystem = await import('expo-file-system');
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: 'base64',
  });

  // base64 → Uint8Array → Blob
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });

  onProgress?.({ loaded: 0, total: blob.size, percent: 10 });

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': mimeType },
    body: blob,
  });

  onProgress?.({ loaded: blob.size, total: blob.size, percent: 100 });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }
}

// Веб-загрузка через File API
async function uploadWeb(
  uploadUrl: string,
  file: File,
  onProgress?: (p: UploadProgress) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress?.({
          loaded: e.loaded,
          total: e.total,
          percent: Math.round((e.loaded / e.total) * 100),
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed: ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(file);
  });
}

export const storageService = {
  getPresignedUrl: async (filename: string): Promise<PresignedUrlResponse> => {
    const response = await apiClient.get<PresignedUrlResponse>('/storage/presigned-url', {
      params: { filename },
    });
    return response.data;
  },

  uploadFile: async (
    fileUriOrFile: string | File,
    filename: string,
    onProgress?: (p: UploadProgress) => void,
  ): Promise<Attachment> => {
    onProgress?.({ loaded: 0, total: 1, percent: 5 });

    const { upload_url, file_url } = await storageService.getPresignedUrl(filename);
    const mimeType = getMimeType(filename);

    onProgress?.({ loaded: 0, total: 1, percent: 15 });

    if (Platform.OS === 'web' && fileUriOrFile instanceof File) {
      await uploadWeb(upload_url, fileUriOrFile, (p) => {
        const mapped = 15 + Math.round(p.percent * 0.85);
        onProgress?.({ ...p, percent: mapped });
      });
    } else {
      await uploadNative(upload_url, fileUriOrFile as string, mimeType, (p) => {
        const mapped = 15 + Math.round(p.percent * 0.85);
        onProgress?.({ ...p, percent: mapped });
      });
    }

    return {
      type: getAttachmentType(filename),
      url: file_url,
      filename,
    };
  },

  // Специальный метод для загрузки аватара — возвращает просто URL строку
  uploadAvatar: async (
    fileUri: string,
    filename: string,
    onProgress?: (p: UploadProgress) => void,
  ): Promise<string> => {
    const attachment = await storageService.uploadFile(fileUri, filename, onProgress);
    return attachment.url;
  },
};