import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type RecentState = {
  items: string[];
  add: (q: string) => void;
  clear: () => void;
};

export const useRecentSearches = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      add: (q) =>
        set((s) => {
          const v = q.trim();
          if (v.length < 2) return s;
          return { items: [v, ...s.items.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8) };
        }),
      clear: () => set({ items: [] }),
    }),
    { name: 'habita237-recent-searches', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
