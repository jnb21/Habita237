import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Chip } from '@/components/ui';
import { countActiveFilters, useFilters } from '@/stores/filters';
import { spacing } from '@/theme';

export function QuickFilters() {
  const { t } = useTranslation();
  const filters = useFilters();
  const count = countActiveFilters(filters);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <Chip
        testID="chip-filters"
        label={count ? `${t('filters.title')} (${count})` : t('filters.title')}
        icon="options-outline"
        selected={count > 0}
        onPress={() => router.push('/filters')}
      />
      <Chip
        testID="chip-night"
        label={t('filters.perNight')}
        icon="moon-outline"
        selected={filters.priceMode === 'night'}
        onPress={() => filters.set({ priceMode: filters.priceMode === 'night' ? null : 'night' })}
      />
      <Chip
        testID="chip-month"
        label={t('filters.perMonth')}
        icon="calendar-outline"
        selected={filters.priceMode === 'month'}
        onPress={() => filters.set({ priceMode: filters.priceMode === 'month' ? null : 'month' })}
      />
      <Chip
        label={t('filters.verifiedOnly')}
        icon="shield-checkmark-outline"
        selected={filters.verifiedOnly}
        onPress={() => filters.set({ verifiedOnly: !filters.verifiedOnly })}
      />
      <Chip
        label={t('filters.furnished')}
        icon="bed-outline"
        selected={filters.furnished === true}
        onPress={() => filters.set({ furnished: filters.furnished ? null : true })}
      />
      <Chip
        label={t('filters.price')}
        trailingIcon="chevron-down"
        selected={filters.priceMin != null || filters.priceMax != null}
        onPress={() => router.push('/filters')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.sm },
});
