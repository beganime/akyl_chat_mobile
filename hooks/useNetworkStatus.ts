import { useEffect, useRef, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { toast } from '../services/toast';

// Установка: npx expo install @react-native-community/netinfo
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const wasOffline = useRef(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const online = state.isConnected === true && state.isInternetReachable !== false;

      if (!online && !wasOffline.current) {
        wasOffline.current = true;
        setIsOnline(false);
        toast.noInternet();
      } else if (online && wasOffline.current) {
        wasOffline.current = false;
        setIsOnline(true);
        toast.success('Соединение восстановлено', '✅ Онлайн');
      }
    });

    return () => unsubscribe();
  }, []);

  return { isOnline };
}