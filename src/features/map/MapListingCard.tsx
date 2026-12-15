import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, VerifiedBadge } from '@/components/ui';
import { HeartButton } from '@/features/listings/components/HeartButton';
import { ListingImage } from '@/features/listings/components/ListingImage';
import { PriceText } from '@/features/listings/components/PriceText';
import { showsVerifiedBadge, type ListingCard } from '@/features/listings/types';
import { formatDistance } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { useTranslation } from 'react-i18next';

export function MapListingCard({ listing, width }: { listing: ListingCard; width: number }) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const place = [listing.neighbourhood_name, listing.city_name].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/listing/${listing.id}`)}
      style={({ pressed }) => [styles.card, { width }, pressed && { opacity: 0.92 }]}>
      <ListingImage
        path={listing.cover_path}
        propertyType={listing.property_type}
        style={styles.image}
        iconSize={28}
      />
      <View style={styles.body}>
        {showsVerifiedBadge(listing) ? <VerifiedBadge label={t('common.verified')} /> : null}
        <Text variant="bodyStrong" numberOfLines={2}>
          {listing.title}
        </Text>
        <Text variant="small" muted numberOfLines={1}>
          {[place, listing.distance_m != null ? formatDistance(listing.distance_m, lang) : null]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <PriceText listing={listing} variant="smallStrong" />
      </View>
      <View style={styles.heart}>
        <HeartButton listingId={listing.id} size={30} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.sm,
    gap: spacing.md,
    ...shadow.floating,
  },
  image: { width: 104, height: 104, borderRadius: radius.md },
  body: { flex: 1, gap: 3, justifyContent: 'center', paddingRight: 28 },
  heart: { position: 'absolute', top: spacing.sm, right: spacing.sm },
});
