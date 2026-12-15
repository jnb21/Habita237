import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { SectionHeader } from '@/components/ui';
import { ListingCard } from '@/features/listings/components/ListingCard';
import { ListingCardSkeleton } from '@/features/listings/components/ListingCardSkeleton';
import { useListingsSection } from '@/features/listings/hooks';
import type { SearchOverrides } from '@/features/listings/searchArgs';
import type { ListingCard as ListingCardData } from '@/features/listings/types';
import { spacing } from '@/theme';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function ListingCarousel({
  title,
  subtitle,
  overrides,
  onlyRecent,
  onSeeAll,
  seeAllLabel,
}: {
  title: string;
  subtitle?: string;
  overrides: SearchOverrides;
  onlyRecent?: boolean;
  onSeeAll?: () => void;
  seeAllLabel?: string;
}) {
  const { data, isPending } = useListingsSection(overrides);
  const [now] = useState(Date.now);
  let items: ListingCardData[] = data ?? [];
  if (onlyRecent) {
    items = items.filter((l) => l.published_at && now - new Date(l.published_at).getTime() < WEEK_MS);
  }
  // Empty rows are hidden: the home screen only shows what is worth scrolling.
  if (!isPending && items.length === 0) return null;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        subtitle={subtitle}
        actionLabel={onSeeAll ? seeAllLabel : undefined}
        onAction={onSeeAll}
      />
      {isPending ? (
        <View style={styles.skeletonRow}>
          <ListingCardSkeleton layout="carousel" />
          <ListingCardSkeleton layout="carousel" />
        </View>
      ) : (
        <FlatList
          horizontal
          data={items}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => <ListingCard listing={item} layout="carousel" isNew={onlyRecent} />}
          contentContainerStyle={styles.row}
          showsHorizontalScrollIndicator={false}
          snapToInterval={264 + spacing.md}
          decelerationRate="fast"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { paddingHorizontal: spacing.lg, gap: spacing.md },
  skeletonRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, overflow: 'hidden' },
});
