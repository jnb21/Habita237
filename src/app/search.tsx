import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, Icon, IconButton, Text } from '@/components/ui';
import { searchListings } from '@/features/listings/api';
import { ListingRow } from '@/features/listings/components/ListingRow';
import { buildSearchArgs } from '@/features/listings/searchArgs';
import { PROPERTY_TYPES } from '@/features/listings/types';
import { searchPlaces, useCities, type Place } from '@/features/location/api';
import { useFilters } from '@/stores/filters';
import { useLocationStore } from '@/stores/location';
import { useRecentSearches } from '@/stores/recentSearches';
import { colors, font, radius, spacing } from '@/theme';

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export default function SearchScreen() {
  const { t } = useTranslation();
  const filters = useFilters();
  const origin = useLocationStore((s) => s.origin);
  const setOrigin = useLocationStore((s) => s.setOrigin);
  const recent = useRecentSearches();
  const cities = useCities().data ?? [];

  const [text, setText] = useState(filters.query);
  const q = useDebounced(text.trim(), 250);
  const active = q.length >= 2;

  const places = useQuery({
    queryKey: ['places', q],
    queryFn: () => searchPlaces(q),
    enabled: active,
    placeholderData: (prev) => prev,
  });
  const listings = useQuery({
    queryKey: ['listings', 'suggest', q, origin.lat, origin.lng],
    queryFn: () => searchListings(buildSearchArgs({ ...filters, query: q }, origin, { limit: 8 })),
    enabled: active,
    placeholderData: (prev) => prev,
  });

  const submit = (value = text) => {
    const v = value.trim();
    recent.add(v);
    filters.set({ query: v });
    router.back();
  };

  const pickPlace = (p: Place) => {
    setOrigin({
      lat: p.lat,
      lng: p.lng,
      label: p.kind === 'city' ? p.city_name : `${p.name}, ${p.city_name}`,
      cityId: p.city_id,
      source: 'city',
    });
    recent.add(p.name);
    filters.set({ query: '' });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.bar}>
        <IconButton name="arrow-back" accessibilityLabel={t('common.back')} onPress={() => router.back()} />
        <View style={styles.inputWrap}>
          <Icon name="search" size={18} color={colors.textMuted} />
          <TextInput
            testID="search-input"
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.textSubtle}
            returnKeyType="search"
            onSubmitEditing={() => submit()}
            style={styles.input}
            autoCorrect={false}
          />
          {text ? (
            <Pressable hitSlop={10} onPress={() => setText('')} accessibilityLabel={t('common.reset')}>
              <Icon name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {!active ? (
          <>
            {recent.items.length ? (
              <View style={styles.block}>
                <View style={styles.blockHead}>
                  <Text variant="subheading">{t('search.recent')}</Text>
                  <Pressable onPress={recent.clear} hitSlop={8}>
                    <Text variant="smallStrong" color={colors.brand}>
                      {t('search.clearRecent')}
                    </Text>
                  </Pressable>
                </View>
                {recent.items.map((r) => (
                  <Pressable key={r} style={styles.recentRow} onPress={() => submit(r)}>
                    <Icon name="time-outline" size={18} color={colors.textMuted} />
                    <Text>{r}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.block}>
              <Text variant="subheading">{t('location.cities')}</Text>
              <View style={styles.wrap}>
                {cities.slice(0, 8).map((c) => (
                  <Chip
                    key={c.id}
                    label={c.name}
                    icon="location-outline"
                    onPress={() =>
                      pickPlace({
                        kind: 'city',
                        city_id: c.id,
                        neighbourhood_id: 0,
                        name: c.name,
                        city_name: c.name,
                        lat: c.lat,
                        lng: c.lng,
                      })
                    }
                  />
                ))}
              </View>
            </View>
            <View style={styles.block}>
              <Text variant="subheading">{t('search.popular')}</Text>
              <View style={styles.wrap}>
                {PROPERTY_TYPES.map((p) => (
                  <Chip
                    key={p.value}
                    label={t(`propertyType.${p.value}`)}
                    icon={p.icon}
                    onPress={() => {
                      filters.set({ propertyTypes: [p.value], query: '' });
                      router.back();
                    }}
                  />
                ))}
              </View>
            </View>
          </>
        ) : (
          <>
            {places.data?.length ? (
              <View style={styles.block}>
                <Text variant="subheading">{t('search.places')}</Text>
                {places.data.map((p) => (
                  <Pressable
                    key={`${p.kind}-${p.city_id}-${p.neighbourhood_id ?? ''}`}
                    style={styles.placeRow}
                    onPress={() => pickPlace(p)}>
                    <View style={styles.placeIcon}>
                      <Icon name={p.kind === 'city' ? 'business-outline' : 'location-outline'} size={18} />
                    </View>
                    <View>
                      <Text variant="bodyStrong">{p.name}</Text>
                      {p.kind === 'neighbourhood' ? (
                        <Text variant="small" muted>
                          {p.city_name}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.block}>
              <Text variant="subheading">{t('search.listings')}</Text>
              {listings.data?.length ? (
                listings.data.map((l) => <ListingRow key={l.id} listing={l} />)
              ) : listings.isFetched ? (
                <Text muted>{t('search.noResults', { query: q })}</Text>
              ) : null}
              {listings.data?.length ? (
                <Pressable style={styles.seeAll} onPress={() => submit()}>
                  <Text variant="bodyStrong" color={colors.brand}>
                    {t('search.seeAllResults')}
                  </Text>
                  <Icon name="arrow-forward" size={16} color={colors.brand} />
                </Pressable>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    height: 46,
  },
  input: { flex: 1, ...font.body, color: colors.text, paddingVertical: 0, outlineWidth: 0 },
  content: { padding: spacing.lg, gap: spacing.xxl },
  block: { gap: spacing.md },
  blockHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
});
