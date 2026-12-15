import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { registerForPushNotifications, useNotificationRouting } from '@/features/notifications/registerPush';
import { restoreLanguage } from '@/lib/i18n';
import { queryClient, queryPersister } from '@/lib/queryClient';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.brand,
    background: colors.background,
    card: colors.background,
  },
};

/** Only browsing data is cached on the phone (not chats or private data). */
const PERSISTED_QUERIES = new Set(['listings', 'cities', 'neighbourhoods']);

export default function RootLayout() {
  useEffect(() => {
    restoreLanguage();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: queryPersister,
            maxAge: 24 * 60 * 60 * 1000,
            buster: '1',
            dehydrateOptions: {
              shouldDehydrateQuery: (q) =>
                q.state.status === 'success' && PERSISTED_QUERIES.has(String(q.queryKey[0])),
            },
          }}>
          <AuthProvider>
            <ThemeProvider value={navTheme}>
              <RootNavigator />
              <StatusBar style="dark" />
            </ThemeProvider>
          </AuthProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { t } = useTranslation();
  const { session, loading, profile, isAdmin, userId } = useAuth();
  const signedIn = !!session;
  const needsOnboarding = signedIn && !!profile && !profile.onboarded;
  const ready = !needsOnboarding;

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync().catch(() => {});
  }, [loading]);

  useEffect(() => {
    if (userId && profile?.onboarded) registerForPushNotifications(userId);
  }, [userId, profile?.onboarded]);

  useNotificationRouting(signedIn && ready && !loading);

  // Mount the navigator only once the saved session is known (the splash screen stays up
  // meanwhile). Otherwise the guards would briefly treat a signed-in user as a visitor and
  // bounce deep links (/chat/…, /publish) back to Home.
  const [booted, setBooted] = useState(false);
  if (!booted && !loading) setBooted(true);
  if (!booted) return null;

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}>
      {/* Browsing: open to everyone */}
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="listing/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="location" options={{ presentation: 'modal', title: t('location.title') }} />
        <Stack.Screen name="filters" options={{ presentation: 'modal', title: t('filters.title') }} />
        <Stack.Screen name="legal/[doc]" options={{ title: '' }} />
      </Stack.Protected>

      {/* Sign-in flow: only when signed out */}
      <Stack.Protected guard={ready && !signedIn}>
        <Stack.Screen name="sign-in" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="verify-code" options={{ title: '' }} />
      </Stack.Protected>

      {/* Account features: signed in */}
      <Stack.Protected guard={ready && signedIn}>
        <Stack.Screen name="chat/[id]" options={{ title: '' }} />
        <Stack.Screen name="my-listings" options={{ title: t('myListings.title') }} />
        <Stack.Screen name="publish" options={{ title: '', presentation: 'fullScreenModal' }} />
        <Stack.Screen name="verification" options={{ title: t('verification.title') }} />
        <Stack.Screen name="edit-profile" options={{ title: t('account.editProfile') }} />
        <Stack.Screen name="report/[id]" options={{ presentation: 'modal', title: t('report.title') }} />
        <Stack.Screen name="claim/[id]" options={{ presentation: 'modal', title: t('claim.title') }} />
      </Stack.Protected>

      {/* Admin only */}
      <Stack.Protected guard={ready && signedIn && isAdmin}>
        <Stack.Screen name="admin/index" options={{ title: t('admin.title') }} />
        <Stack.Screen name="admin/verifications" options={{ title: t('admin.verifications') }} />
        <Stack.Screen name="admin/reports" options={{ title: t('admin.reports') }} />
        <Stack.Screen name="admin/claims" options={{ title: t('admin.claims') }} />
      </Stack.Protected>

      {/* First sign-in: finish the profile before anything else */}
      <Stack.Protected guard={needsOnboarding}>
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack.Protected>
    </Stack>
  );
}
