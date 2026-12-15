import * as Location from 'expo-location';
import { useCallback } from 'react';

import { useLocationStore } from '@/stores/location';

import { nearestPlaceLabel } from './api';

/** Ask for location once, then label the position with the nearest quartier ("Akwa, Douala"). */
export function useLocateMe() {
  const setOrigin = useLocationStore((s) => s.setOrigin);
  const setStatus = useLocationStore((s) => s.setStatus);

  return useCallback(async (): Promise<boolean> => {
    setStatus('locating');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setStatus('denied');
        return false;
      }
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const { latitude: lat, longitude: lng } = position.coords;
      const place = await nearestPlaceLabel(lat, lng).catch(() => ({ label: null, cityId: null }));
      setOrigin({ lat, lng, label: place.label, cityId: place.cityId, source: 'gps' });
      return true;
    } catch {
      setStatus('denied');
      return false;
    }
  }, [setOrigin, setStatus]);
}
