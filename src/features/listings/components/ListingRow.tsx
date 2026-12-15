import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDistance } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { radius, spacing } from '@/theme';

import type { ListingCard } from '../types';
import { ListingImage } from './ListingImage';
import { PriceText } from './PriceText';

/** Compact row used in search suggestions. */
export function ListingRow({ listing, onPress }: { listing: ListingCard; onPress?: () => void }) {
  const lang = useAppLanguage();
  const place = [listing.neighbourhood_name, listing.city_name].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress ?? (() => router.push(`/listing/${listing.id}`))}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <ListingImage
        path={listing.cover_path}
        propertyType={listing.property_type}
        style={styles.thumb}
        iconSize={22}
      />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {listing.title}
        </Text>
        <Text variant="small" muted numberOfLines={1}>
          {[place, listing.distance_m != null ? formatDistance(listing.distance_m, lang) : null]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <PriceText listing={listing} variant="smallStrong" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  body: { flex: 1, gap: 2 },
});
