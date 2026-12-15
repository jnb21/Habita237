import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton, Text } from '@/components/ui';
import { QuickFilters } from '@/features/home/QuickFilters';
import { SearchBarButton } from '@/features/home/SearchBarButton';
import { useMapListings } from '@/features/listings/hooks';
import { regionToBBox } from '@/features/listings/searchArgs';
import type { ListingCard } from '@/features/listings/types';
import { useLocateMe } from '@/features/location/useLocateMe';
import { ListingsMap } from '@/features/map/ListingsMap';
import { MapListingCard } from '@/features/map/MapListingCard';
import type { ListingsMapHandle, MapRegion } from '@/features/map/types';
import { useLocationStore } from '@/stores/location';
import { colors, radius, shadow, spacing } from '@/theme';

const DELTA = 0.06;

export default function MapScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - spacing.xxxl * 2, 420);
  const origin = useLocationStore((s) => s.origin);
  const locate = useLocateMe();

  const initialRegion = useMemo<MapRegion>(
    () => ({ latitude: origin.lat, longitude: origin.lng, latitudeDelta: DELTA, longitudeDelta: DELTA }),
    // Only the first origin: afterwards the user drives the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [region, setRegion] = useState<MapRegion>(initialRegion);
  const bbox = useMemo(() => regionToBBox(region), [region]);
  const { data, isFetching } = useMapListings(bbox);
  const listings = useMemo(() => data ?? [], [data]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<ListingsMapHandle>(null);
  const listRef = useRef<FlatList<ListingCard>>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // When the origin changes (new city or GPS), move the map there.
  useEffect(() => {
    const next = { latitude: origin.lat, longitude: origin.lng, latitudeDelta: DELTA, longitudeDelta: DELTA };
    mapRef.current?.recenter(next);
  }, [origin.lat, origin.lng]);

  // Keep the selection valid when the results change.
  useEffect(() => {
    if (selectedId && !listings.some((l) => l.id === selectedId)) setSelectedId(null);
  }, [listings, selectedId]);

  const onRegionChangeComplete = (r: MapRegion) => {
    if (debounce.current) clearTimeout(debounce.current);
    // Fast find: results follow the map as soon as it stops moving.
    debounce.current = setTimeout(() => setRegion(r), 350);
  };

  const selectFromPin = (id: string) => {
    setSelectedId(id);
    const index = listings.findIndex((l) => l.id === id);
    if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
  };

  const selectFromCard = (index: number) => {
    const l = listings[index];
    if (!l || l.id === selectedId) return;
    setSelectedId(l.id);
    mapRef.current?.focus(l.lat, l.lng);
  };

  const recenter = async () => {
    await locate();
    const o = useLocationStore.getState().origin;
    mapRef.current?.recenter({
      latitude: o.lat,
      longitude: o.lng,
      latitudeDelta: DELTA,
      longitudeDelta: DELTA,
    });
  };

  return (
    <View style={styles.root}>
      <ListingsMap
        ref={mapRef}
        listings={listings}
        selectedId={selectedId}
        initialRegion={initialRegion}
        onSelect={selectFromPin}
        onRegionChangeComplete={onRegionChangeComplete}
        showsUserLocation={origin.source === 'gps'}
      />

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.searchWrap}>
          <SearchBarButton />
        </View>
        <QuickFilters />
        <View style={styles.statusRow} pointerEvents="none">
          <View style={styles.countPill}>
            {isFetching ? <ActivityIndicator size="small" color={colors.brand} /> : null}
            <Text variant="smallStrong">
              {listings.length ? t('common.results', { count: listings.length }) : t('map.empty')}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <IconButton
        name="navigate"
        accessibilityLabel={t('map.recenter')}
        onPress={recenter}
        floating
        size={44}
        style={styles.recenter}
        color={colors.brand}
      />

      <FlatList
        ref={listRef}
        testID="map-cards"
        style={styles.cards}
        horizontal
        data={listings}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <MapListingCard listing={item} width={cardWidth} />}
        contentContainerStyle={styles.cardsContent}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + spacing.md}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({
          length: cardWidth + spacing.md,
          offset: (cardWidth + spacing.md) * index,
          index,
        })}
        onMomentumScrollEnd={(e) =>
          selectFromCard(Math.round(e.nativeEvent.contentOffset.x / (cardWidth + spacing.md)))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  top: { position: 'absolute', top: 0, left: 0, right: 0, gap: spacing.sm },
  searchWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, ...shadow.card },
  statusRow: { alignItems: 'center' },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    ...shadow.card,
  },
  recenter: { position: 'absolute', right: spacing.lg, bottom: 170 },
  cards: { position: 'absolute', left: 0, right: 0, bottom: spacing.lg, flexGrow: 0 },
  cardsContent: { paddingHorizontal: spacing.xxxl, gap: spacing.md },
});
