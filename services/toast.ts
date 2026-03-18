import Toast from 'react-native-toast-message';

export const toast = {
  success: (message: string, title?: string) => {
    Toast.show({
      type: 'success',
      text1: title ?? 'Успешно',
      text2: message,
      visibilityTime: 3000,
      position: 'bottom',
    });
  },

  error: (message: string, title?: string) => {
    Toast.show({
      type: 'error',
      text1: title ?? 'Ошибка',
      text2: message,
      visibilityTime: 4000,
      position: 'bottom',
    });
  },

  info: (message: string, title?: string) => {
    Toast.show({
      type: 'info',
      text1: title ?? 'Инфо',
      text2: message,
      visibilityTime: 3000,
      position: 'bottom',
    });
  },

  noInternet: () => {
    Toast.show({
      type: 'error',
      text1: '📵 Нет интернета',
      text2: 'Показаны кэшированные данные',
      visibilityTime: 4000,
      position: 'bottom',
    });
  },
};