import { useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import type { ListingPhoto, PropertyType } from '../types';
import { ListingImage } from './ListingImage';

export function PhotoGallery({
  photos,
  propertyType,
  height = 300,
}: {
  photos: ListingPhoto[];
  propertyType: PropertyType;
  height?: number;
}) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);

  if (!photos.length) {
    return <ListingImage path={null} propertyType={propertyType} style={{ width, height }} iconSize={56} />;
  }

  return (
    <View>
      <FlatList
        horizontal
        pagingEnabled
        data={photos}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <ListingImage path={item.path} propertyType={propertyType} style={{ width, height }} />
        )}
      />
      {photos.length > 1 ? (
        <View style={styles.counter}>
          <Text variant="caption" color={colors.textInverse}>
            {index + 1} / {photos.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  counter: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});
