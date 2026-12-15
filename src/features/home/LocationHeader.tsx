import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { useLocationStore } from '@/stores/location';
import { colors, spacing } from '@/theme';

/** "Near you · Akwa, Douala ▾": tap to change city or use GPS. */
export function LocationHeader() {
  const { t } = useTranslation();
  const origin = useLocationStore((s) => s.origin);
  const status = useLocationStore((s) => s.status);
  const label = status === 'locating' ? t('home.locating') : (origin.label ?? t('home.chooseLocation'));

  return (
    <Pressable
      testID="location-header"
      accessibilityRole="button"
      onPress={() => router.push('/location')}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.7 }]}>
      <View style={styles.iconCircle}>
        <Icon name={origin.source === 'gps' ? 'navigate' : 'location'} size={16} color={colors.brand} />
      </View>
      <View style={styles.texts}>
        <Text variant="caption" muted>
          {origin.source === 'gps' ? t('home.nearYou').toUpperCase() : t('location.title').toUpperCase()}
        </Text>
        <View style={styles.labelRow}>
          <Text variant="subheading" numberOfLines={1} style={styles.label}>
            {label}
          </Text>
          <Icon name="chevron-down" size={18} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flexShrink: 1 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  label: { flexShrink: 1 },
});
