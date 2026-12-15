/* eslint-disable import/no-named-as-default-member -- i18next's API is used through its default instance */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

export const LANGUAGES = ['fr', 'en'] as const;
export type AppLanguage = (typeof LANGUAGES)[number];

const STORAGE_KEY = 'habita237-language';

/** French by default (most of Cameroon); English when the phone is set to English. */
export function detectDeviceLanguage(): AppLanguage {
  const code = getLocales()[0]?.languageCode;
  return code === 'en' ? 'en' : 'fr';
}

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: detectDeviceLanguage(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

/** Apply the language the user picked last time (if any). Call once at startup. */
export async function restoreLanguage() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') await i18n.changeLanguage(saved);
  } catch {
    // Storage unavailable: keep the device language.
  }
}

export async function setAppLanguage(lang: AppLanguage) {
  await i18n.changeLanguage(lang);
  await AsyncStorage.setItem(STORAGE_KEY, lang);
}

/** Current language as a narrow type, for formatters. */
export function useAppLanguage(): AppLanguage {
  const { i18n: instance } = useTranslation();
  return instance.language === 'en' ? 'en' : 'fr';
}

export default i18n;
