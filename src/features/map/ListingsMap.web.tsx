import { forwardRef, useImperativeHandle, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useAppLanguage } from '@/lib/i18n';
import { colors, spacing } from '@/theme';

import { PricePin } from './PricePin';
import type { ListingsMapHandle, ListingsMapProps } from './types';

/**
 * Web fallback (used for browser previews and automated screenshots): the native map SDKs
 * don't run on web, so pins are laid out on a plain board using their real coordinates.
 */
export const ListingsMap = forwardRef<ListingsMapHandle, ListingsMapProps>(function ListingsMap(
  { listings, selectedId, initialRegion, onSelect, onRegionChangeComplete },
  ref,
) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const [region, setRegion] = useState(initialRegion);
  const [size, setSize] = useState({ width: 1, height: 1 });

  useImperativeHandle(ref, () => ({
    focus: () => {},
    recenter: (r) => {
      setRegion(r);
      onRegionChangeComplete(r);
    },
  }));

  const toXY = (lat: number, lng: number) => ({
    left: ((lng - (region.longitude - region.longitudeDelta / 2)) / region.longitudeDelta) * size.width,
    top: (1 - (lat - (region.latitude - region.latitudeDelta / 2)) / region.latitudeDelta) * size.height,
  });

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.board]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <View style={styles.gridH} />
      <View style={styles.gridV} />
      {listings.map((l) => {
        const pos = toXY(l.lat, l.lng);
        if (pos.left < 0 || pos.top < 0 || pos.left > size.width || pos.top > size.height) return null;
        return (
          <Pressable
            key={l.id}
            onPress={() => onSelect(l.id)}
            style={[
              styles.pin,
              { left: pos.left - 30, top: pos.top - 15, zIndex: l.id === selectedId ? 10 : 1 },
            ]}>
            <PricePin listing={l} selected={l.id === selectedId} lang={lang} />
          </Pressable>
        );
      })}
      <View style={styles.note}>
        <Text variant="caption" muted>
          {t('map.unavailableWeb')}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  board: { backgroundColor: '#E8EEE9', overflow: 'hidden' },
  gridH: { position: 'absolute', top: '50%', left: 0, right: 0, height: 1, backgroundColor: '#D5DED7' },
  gridV: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: '#D5DED7' },
  pin: { position: 'absolute', minWidth: 60, alignItems: 'center' },
  note: {
    position: 'absolute',
    top: 150,
    alignSelf: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
