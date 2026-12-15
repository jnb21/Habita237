import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useFavoriteIds, useFavoriteListings } from '@/features/favorites/hooks';
import { ListingCard } from '@/features/listings/components/ListingCard';
import { colors, spacing } from '@/theme';

export default function SavedScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const ids = useFavoriteIds();
  const listings = useFavoriteListings();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text variant="title" style={styles.title}>
        {t('favorites.title')}
      </Text>
      {!session ? (
        <EmptyState
          icon="heart-outline"
          title={t('favorites.empty')}
          message={t('favorites.signIn')}
          actionLabel={t('common.signIn')}
          onAction={() => router.push('/sign-in')}
        />
      ) : ids.isPending || (ids.data?.length && listings.isPending) ? (
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      ) : !ids.data?.length ? (
        <EmptyState
          icon="heart-outline"
          title={t('favorites.empty')}
          message={t('favorites.emptyMessage')}
          actionLabel={t('tabs.home')}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <FlatList
          data={listings.data ?? []}
          keyExtractor={(l) => l.id}
          numColumns={2}
          columnWrapperStyle={styles.columns}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.cell}>
              <ListingCard listing={item} layout="compact" />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  title: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  loader: { marginTop: spacing.xxxl },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.xl },
  columns: { gap: spacing.md },
  cell: { flex: 1 },
});
