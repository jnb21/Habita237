import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Origin = {
  lat: number;
  lng: number;
  /** "Akwa, Douala" */
  label: string | null;
  cityId: string | null;
  source: 'gps' | 'city';
};

/** Douala centre: sensible default before we know where the user is. */
export const DEFAULT_ORIGIN: Origin = {
  lat: 4.0511,
  lng: 9.7679,
  label: 'Douala',
  cityId: 'douala',
  source: 'city',
};

type LocationState = {
  origin: Origin;
  status: 'idle' | 'locating' | 'ready' | 'denied';
  /** We ask for location once on first launch; afterwards only when the user taps "Use my location". */
  askedOnce: boolean;
  setOrigin: (origin: Origin) => void;
  setStatus: (status: LocationState['status']) => void;
  markAsked: () => void;
};

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      origin: DEFAULT_ORIGIN,
      status: 'idle',
      askedOnce: false,
      setOrigin: (origin) => set({ origin, status: 'ready' }),
      setStatus: (status) => set({ status }),
      markAsked: () => set({ askedOnce: true }),
    }),
    {
      name: 'habita237-location',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ origin: s.origin, askedOnce: s.askedOnce }),
    },
  ),
);
