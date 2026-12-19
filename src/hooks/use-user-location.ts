import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { Coords } from '@/lib/geo';

export type LocStatus = 'loading' | 'ok' | 'denied' | 'error';

export function useUserLocation() {
  const [loc, setLoc] = useState<Coords | null>(null);
  const [status, setStatus] = useState<LocStatus>('loading');

  const refresh = useCallback(async (): Promise<Coords | null> => {
    setStatus('loading');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setStatus('denied');
        return null;
      }
      // lokasi terakhir dulu supaya cepat, lalu diperbarui dengan yang akurat
      const last = await Location.getLastKnownPositionAsync({});
      let result: Coords | null = last ? { latitude: last.coords.latitude, longitude: last.coords.longitude } : null;
      if (result) setLoc(result);
      try {
        const cur = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        result = { latitude: cur.coords.latitude, longitude: cur.coords.longitude };
      } catch {}
      if (!result) {
        setStatus('error');
        return null;
      }
      setLoc(result);
      setStatus('ok');
      return result;
    } catch {
      setStatus('error');
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { loc, status, refresh };
}
