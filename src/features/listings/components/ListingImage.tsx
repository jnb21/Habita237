import { Image } from 'expo-image';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui';
import { publicPhotoUrl } from '@/lib/supabase';

import { PLACEHOLDER_COLORS, PROPERTY_TYPE_ICON, type PropertyType } from '../types';

/** Listing photo with a branded placeholder (colour + property icon) when there is none yet. */
export function ListingImage({
  path,
  propertyType,
  style,
  iconSize = 36,
}: {
  path: string | null | undefined;
  propertyType: PropertyType;
  style?: ViewStyle;
  iconSize?: number;
}) {
  const url = publicPhotoUrl(path);
  const [bg, fg] = PLACEHOLDER_COLORS[propertyType];
  if (!url) {
    return (
      <View style={[styles.placeholder, { backgroundColor: bg }, style]}>
        <Icon name={PROPERTY_TYPE_ICON[propertyType]} size={iconSize} color={fg} />
      </View>
    );
  }
  return (
    <View style={[styles.wrap, { backgroundColor: bg }, style]}>
      <Image
        source={{ uri: url }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        cachePolicy="memory-disk"
        recyclingKey={url}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  placeholder: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
