import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, View } from 'react-native';

import { Button, Chip, Input, Screen, Text } from '@/components/ui';
import { PROPERTY_TYPES } from '@/features/listings/types';
import { useFilters, type Filters, type SortKey } from '@/stores/filters';
import { colors, spacing } from '@/theme';

const SORTS: { value: SortKey; key: 'sortDistance' | 'sortNewest' | 'sortPriceAsc' | 'sortPriceDesc' }[] = [
  { value: 'distance', key: 'sortDistance' },
  { value: 'newest', key: 'sortNewest' },
  { value: 'price_asc', key: 'sortPriceAsc' },
  { value: 'price_desc', key: 'sortPriceDesc' },
];

const toNumber = (v: string) => {
  const n = parseInt(v.replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export default function FiltersScreen() {
  const { t } = useTranslation();
  const store = useFilters();
  // Edit a local copy; apply on "Show results" so the feed doesn't refetch on every tap.
  const [f, setF] = useState<Filters>({
    query: store.query,
    propertyTypes: store.propertyTypes,
    priceMode: store.priceMode,
    priceMin: store.priceMin,
    priceMax: store.priceMax,
    bedroomsMin: store.bedroomsMin,
    furnished: store.furnished,
    verifiedOnly: store.verifiedOnly,
    sort: store.sort,
  });
  const patch = (p: Partial<Filters>) => setF((prev) => ({ ...prev, ...p }));

  return (
    <Screen
      scroll
      edges={['bottom']}
      footer={
        <View style={styles.footer}>
          <Button
            title={t('common.reset')}
            variant="outline"
            style={styles.flex}
            onPress={() => {
              store.reset();
              router.back();
            }}
          />
          <Button
            testID="apply-filters"
            title={t('filters.showResults')}
            style={styles.flex}
            onPress={() => {
              store.set(f);
              router.back();
            }}
          />
        </View>
      }>
      <View style={styles.section}>
        <Text variant="subheading">{t('filters.price')}</Text>
        <View style={styles.wrap}>
          <Chip
            label={t('filters.perNight')}
            icon="moon-outline"
            selected={f.priceMode === 'night'}
            onPress={() => patch({ priceMode: f.priceMode === 'night' ? null : 'night' })}
          />
          <Chip
            label={t('filters.perMonth')}
            icon="calendar-outline"
            selected={f.priceMode === 'month'}
            onPress={() => patch({ priceMode: f.priceMode === 'month' ? null : 'month' })}
          />
        </View>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Input
              label={t('filters.priceMin')}
              keyboardType="number-pad"
              placeholder="0"
              value={f.priceMin?.toString() ?? ''}
              onChangeText={(v) => patch({ priceMin: toNumber(v) })}
            />
          </View>
          <View style={styles.flex}>
            <Input
              label={t('filters.priceMax')}
              keyboardType="number-pad"
              placeholder="∞"
              value={f.priceMax?.toString() ?? ''}
              onChangeText={(v) => patch({ priceMax: toNumber(v) })}
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="subheading">{t('publish.propertyType')}</Text>
        <View style={styles.wrap}>
          {PROPERTY_TYPES.map((p) => (
            <Chip
              key={p.value}
              label={t(`propertyType.${p.value}`)}
              icon={p.icon}
              selected={f.propertyTypes.includes(p.value)}
              onPress={() =>
                patch({
                  propertyTypes: f.propertyTypes.includes(p.value)
                    ? f.propertyTypes.filter((x) => x !== p.value)
                    : [...f.propertyTypes, p.value],
                })
              }
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="subheading">{t('filters.bedrooms')}</Text>
        <View style={styles.wrap}>
          <Chip
            label={t('filters.bedroomsAny')}
            selected={f.bedroomsMin == null}
            onPress={() => patch({ bedroomsMin: null })}
          />
          {[1, 2, 3, 4].map((n) => (
            <Chip
              key={n}
              label={t('filters.bedroomsMin', { count: n })}
              selected={f.bedroomsMin === n}
              onPress={() => patch({ bedroomsMin: n })}
            />
          ))}
        </View>
      </View>

      <View style={styles.switchRow}>
        <Text variant="bodyStrong">{t('filters.furnished')}</Text>
        <Switch
          value={f.furnished === true}
          onValueChange={(v) => patch({ furnished: v ? true : null })}
          trackColor={{ true: colors.brand, false: colors.surfaceStrong }}
        />
      </View>
      <View style={styles.switchRow}>
        <Text variant="bodyStrong">{t('filters.verifiedOnly')}</Text>
        <Switch
          value={f.verifiedOnly}
          onValueChange={(v) => patch({ verifiedOnly: v })}
          trackColor={{ true: colors.brand, false: colors.surfaceStrong }}
        />
      </View>

      <View style={styles.section}>
        <Text variant="subheading">{t('filters.sort')}</Text>
        <View style={styles.wrap}>
          {SORTS.map((s) => (
            <Chip
              key={s.value}
              label={t(`filters.${s.key}`)}
              selected={(f.sort ?? 'distance') === s.value}
              onPress={() => patch({ sort: s.value })}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, paddingTop: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: spacing.md },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
});
