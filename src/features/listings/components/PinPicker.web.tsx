import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

export function PinPicker({
  lat,
  lng,
}: {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}) {
  return (
    <View style={styles.wrap}>
      <Icon name="location" size={36} color={colors.brand} />
      <Text variant="small" muted>
        {lat.toFixed(5)}, {lng.toFixed(5)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 160,
    borderRadius: radius.lg,
    backgroundColor: '#E8EEE9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
