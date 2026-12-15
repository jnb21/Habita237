import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatCompactXAF } from '@/lib/format';
import { colors, shadow } from '@/theme';

import type { ListingCard } from '@/features/listings/types';
import { primaryPrice } from '@/features/listings/types';

export function PricePin({
  listing,
  selected,
  lang,
}: {
  listing: ListingCard;
  selected: boolean;
  lang: 'fr' | 'en';
}) {
  const price = primaryPrice(listing);
  const label = price ? formatCompactXAF(price.amount, lang) : '•';
  return (
    <View style={[styles.pin, selected ? styles.selected : styles.idle]}>
      <Text variant="smallStrong" color={selected ? colors.textInverse : colors.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...shadow.card,
  },
  idle: { backgroundColor: colors.background, borderColor: colors.border },
  selected: { backgroundColor: colors.text, borderColor: colors.text, transform: [{ scale: 1.1 }] },
});
