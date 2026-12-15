import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/ui';
import { radius, spacing } from '@/theme';

export function ListingCardSkeleton({ layout = 'full' }: { layout?: 'carousel' | 'full' }) {
  const width = layout === 'carousel' ? 264 : '100%';
  return (
    <View style={[styles.wrap, { width }]}>
      <Skeleton width={width} height={layout === 'carousel' ? 170 : 210} rounded={radius.lg} />
      <Skeleton width="70%" height={16} />
      <Skeleton width="45%" height={12} />
      <Skeleton width="35%" height={14} />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.sm } });
