import { router } from 'expo-router';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, Text, VerifiedBadge } from '@/components/ui';
import { formatDistance } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { useFilters } from '@/stores/filters';
import { radius, spacing } from '@/theme';

import { showsVerifiedBadge, type ListingCard as ListingCardData } from '../types';
import { HeartButton } from './HeartButton';
import { ListingImage } from './ListingImage';
import { PriceText } from './PriceText';

type Props = {
  listing: ListingCardData;
  /** "carousel" = fixed width for horizontal rows, "full" = full width in vertical lists. */
  layout?: 'carousel' | 'full' | 'compact';
  onPress?: () => void;
  isNew?: boolean;
};

export const ListingCard = memo(function ListingCard({ listing, layout = 'full', onPress, isNew }: Props) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const priceMode = useFilters((s) => s.priceMode);
  const open = onPress ?? (() => router.push(`/listing/${listing.id}`));
  const place = [listing.neighbourhood_name, listing.city_name].filter(Boolean).join(', ');
  const distance = listing.distance_m != null ? formatDistance(listing.distance_m, lang) : null;
  const imageStyle =
    layout === 'carousel'
      ? styles.imageCarousel
      : layout === 'compact'
        ? styles.imageCompact
        : styles.imageFull;

  return (
    <Pressable
      testID={`listing-card-${listing.id}`}
      accessibilityRole="button"
      accessibilityLabel={listing.title}
      onPress={open}
      style={({ pressed }) => [
        layout === 'carousel' ? styles.carousel : styles.full,
        pressed && styles.pressed,
      ]}>
      <View>
        <ListingImage path={listing.cover_path} propertyType={listing.property_type} style={imageStyle} />
        <View style={styles.badges}>
          {listing.is_curated ? (
            <Badge label={t(`propertyType.${listing.property_type}`)} tone="dark" icon="key" />
          ) : null}
          {showsVerifiedBadge(listing) ? <VerifiedBadge label={t('common.verified')} /> : null}
          {isNew ? <Badge label={t('common.new')} tone="accent" /> : null}
        </View>
        <View style={styles.heart}>
          <HeartButton listingId={listing.id} size={layout === 'compact' ? 30 : 34} />
        </View>
      </View>
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {listing.title}
        </Text>
        <Text variant="small" muted numberOfLines={1}>
          {[place, distance].filter(Boolean).join(' · ')}
        </Text>
        <PriceText listing={listing} prefer={priceMode} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  carousel: { width: 264 },
  full: { width: '100%' },
  pressed: { opacity: 0.9 },
  imageCarousel: { width: 264, height: 170, borderRadius: radius.lg },
  imageFull: { width: '100%', aspectRatio: 16 / 10, borderRadius: radius.lg },
  imageCompact: { width: '100%', height: 130, borderRadius: radius.md },
  badges: { position: 'absolute', top: spacing.sm, left: spacing.sm, gap: spacing.xs, flexDirection: 'row' },
  heart: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  body: { paddingTop: spacing.sm, gap: 2 },
});
