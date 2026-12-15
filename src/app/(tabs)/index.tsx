import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, SectionHeader, Text } from '@/components/ui';
import { CategoryRail } from '@/features/home/CategoryRail';
import { ListingCarousel } from '@/features/home/ListingCarousel';
import { LocationHeader } from '@/features/home/LocationHeader';
import { QuickFilters } from '@/features/home/QuickFilters';
import { SearchBarButton } from '@/features/home/SearchBarButton';
import { ListingCard } from '@/features/listings/components/ListingCard';
import { ListingCardSkeleton } from '@/features/listings/components/ListingCardSkeleton';
import { useListingFeed } from '@/features/listings/hooks';
import { useLocateMe } from '@/features/location/useLocateMe';
import { isConfigured } from '@/lib/env';
import { countActiveFilters, useFilters } from '@/stores/filters';
import { useLocationStore } from '@/stores/location';
import { colors, spacing } from '@/theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const filters = useFilters();
  const setFilters = useFilters((s) => s.set);
  const resetFilters = useFilters((s) => s.reset);
  const origin = useLocationStore((s) => s.origin);
  const locationStatus = useLocationStore((s) => s.status);
  const askedOnce = useLocationStore((s) => s.askedOnce);
  const markAsked = useLocationStore((s) => s.markAsked);
  const locate = useLocateMe();

  // Ask for location on first launch; refresh it silently later if the user chose GPS.
  useEffect(() => {
    if (!askedOnce) {
      markAsked();
      locate();
    } else if (origin.source === 'gps') {
      locate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // With a search, a category or a filter, the home turns into a results list.
  const isFiltering = countActiveFilters(filters) > 0 || filters.query.trim().length >= 2;
  const feed = useListingFeed();
  const listings = useMemo(() => feed.data?.pages.flat() ?? [], [feed.data]);

  const header = (
    <View style={styles.headerContent}>
      <CategoryRail />
      <QuickFilters />
      {!isFiltering ? (
        <View style={styles.sections}>
          <ListingCarousel
            title={t('home.sectionNearYou')}
            subtitle={origin.label ?? undefined}
            overrides={{ sort: 'distance' }}
          />
          <ListingCarousel
            title={t('home.sectionHotels')}
            overrides={{ propertyTypes: ['hotel', 'guesthouse'], sort: 'distance' }}
            seeAllLabel={t('common.seeAll')}
            onSeeAll={() => setFilters({ propertyTypes: ['hotel', 'guesthouse'] })}
          />
          <ListingCarousel
            title={t('home.sectionShortStays')}
            overrides={{ stayType: 'short', sort: 'distance' }}
            seeAllLabel={t('common.seeAll')}
            onSeeAll={() => setFilters({ priceMode: 'night' })}
          />
          <ListingCarousel
            title={t('home.sectionVerified')}
            overrides={{ verifiedOnly: true, sort: 'distance' }}
            seeAllLabel={t('common.seeAll')}
            onSeeAll={() => setFilters({ verifiedOnly: true })}
          />
          <ListingCarousel title={t('home.sectionNew')} overrides={{ sort: 'newest' }} onlyRecent />
        </View>
      ) : null}
      <SectionHeader
        title={isFiltering ? t('common.results', { count: listings.length }) : t('home.sectionAll')}
        subtitle={t('home.sortedByDistance')}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <LocationHeader />
        <SearchBarButton />
      </View>
      {!isConfigured ? (
        <EmptyState
          icon="construct-outline"
          title={t('common.appName')}
          message={t('errors.notConfigured')}
        />
      ) : (
        <FlatList
          testID="home-feed"
          data={listings}
          keyExtractor={(l) => l.id}
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <View style={styles.feedItem}>
              <ListingCard listing={item} layout="full" />
            </View>
          )}
          ListEmptyComponent={
            feed.isPending ? (
              <View style={styles.feedItem}>
                <ListingCardSkeleton />
              </View>
            ) : feed.isError ? (
              <EmptyState
                icon="cloud-offline-outline"
                title={t('errors.network')}
                actionLabel={t('common.retry')}
                onAction={() => feed.refetch()}
              />
            ) : (
              <EmptyState
                icon="search-outline"
                title={t('home.emptyTitle')}
                message={t('home.emptyMessage')}
                actionLabel={isFiltering ? t('home.clearFilters') : undefined}
                onAction={isFiltering ? resetFilters : undefined}
              />
            )
          }
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.brand} />
            ) : undefined
          }
          onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
          onEndReachedThreshold={0.6}
          refreshControl={
            <RefreshControl
              refreshing={feed.isRefetching && !feed.isFetchingNextPage}
              onRefresh={() => {
                feed.refetch();
              }}
              tintColor={colors.brand}
            />
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
      {origin.source !== 'gps' && locationStatus === 'denied' ? (
        <View style={styles.banner}>
          <Text variant="small" color={colors.textInverse}>
            {t('home.locationOff')}
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerContent: { gap: spacing.xl, paddingBottom: spacing.md },
  sections: { gap: spacing.xxl, paddingTop: spacing.xs },
  list: { paddingBottom: spacing.xxxl },
  feedItem: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  footer: { padding: spacing.lg },
  banner: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.text,
    padding: spacing.md,
    borderRadius: 12,
  },
});
