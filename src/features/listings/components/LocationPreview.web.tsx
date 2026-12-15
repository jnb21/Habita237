import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius } from '@/theme';

export function LocationPreview(_: { lat: number; lng: number }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Icon name="location" size={28} color={colors.brand} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 180,
    borderRadius: radius.lg,
    backgroundColor: '#E8EEE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(11,110,79,0.18)',
    borderWidth: 2,
    borderColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
