import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { startConversation } from '@/features/chat/api';
import { telUrl, whatsappUrl } from '@/lib/contact';

import { getListingContact } from './api';
import type { ListingDetail } from './types';

/** Contact actions for a listing. Visitors are asked to sign in; numbers are only fetched for signed-in users. */
export function useListingContactActions(listing: ListingDetail | null | undefined) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const signedIn = !!session;

  const contact = useQuery({
    queryKey: ['contact', listing?.id],
    queryFn: () => getListingContact(listing!.id),
    enabled: !!listing && signedIn,
    staleTime: 10 * 60_000,
  });

  const message = useMutation({
    mutationFn: () => startConversation(listing!.id),
    onSuccess: (conversationId) => router.push(`/chat/${conversationId}`),
    onError: () => Alert.alert(t('errors.generic')),
  });

  const requireSignIn = () => {
    if (!signedIn) {
      router.push('/sign-in');
      return false;
    }
    return true;
  };

  const open = async (url: string | null) => {
    if (!url) return Alert.alert(t('errors.generic'));
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('errors.generic'));
    }
  };

  return {
    signedIn,
    canMessage: !!listing && !listing.is_curated,
    messaging: message.isPending,
    whatsapp: async () => {
      if (!listing || !requireSignIn()) return;
      const c = contact.data ?? (await contact.refetch()).data;
      const number = c?.whatsapp ?? c?.phone;
      open(number ? whatsappUrl(number, t('listing.whatsappMessage', { title: listing.title })) : null);
    },
    call: async () => {
      if (!listing || !requireSignIn()) return;
      const c = contact.data ?? (await contact.refetch()).data;
      open(c?.phone ? telUrl(c.phone) : null);
    },
    message: () => {
      if (!listing || !requireSignIn()) return;
      message.mutate();
    },
  };
}
