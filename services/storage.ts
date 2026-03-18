import * as FileSystem from 'expo-file-system';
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
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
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

export const storageService = {
  getPresignedUrl: async (filename: string): Promise<PresignedUrlResponse> => {
    const response = await apiClient.get<PresignedUrlResponse>(
      '/storage/presigned-url',
      { params: { filename } }
    );
    return response.data;
  },

  // Используем fetch + blob вместо FileSystem.createUploadTask
  // чтобы избежать проблем с FileSystemUploadType
  uploadToPresignedUrl: async (
    uploadUrl: string,
    fileUri: string,
    mimeType: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<void> => {
    // Читаем файл как base64
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: 'base64',
    });

    // Конвертируем base64 -> Uint8Array -> Blob
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });

    // Симулируем прогресс (fetch не даёт реального upload progress)
    onProgress?.({ loaded: 0, total: blob.size, percent: 10 });

    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      body: blob,
    });

    onProgress?.({ loaded: blob.size, total: blob.size, percent: 100 });

    if (!response.ok) {
      throw new Error(`Ошибка загрузки: статус ${response.status}`);
    }
  },

  uploadFile: async (
    fileUri: string,
    filename: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<Attachment> => {
    onProgress?.({ loaded: 0, total: 1, percent: 5 });

    const { upload_url, file_url } = await storageService.getPresignedUrl(filename);
    const mimeType = getMimeType(filename);

    onProgress?.({ loaded: 0, total: 1, percent: 15 });

    await storageService.uploadToPresignedUrl(upload_url, fileUri, mimeType, (p) => {
      // Маппим прогресс загрузки в диапазон 15–100%
      const mapped = 15 + Math.round(p.percent * 0.85);
      onProgress?.({ ...p, percent: mapped });
    });

    return {
      type: getAttachmentType(filename),
      url: file_url,
      filename,
    };
  },
};