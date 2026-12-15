import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { PROPERTY_TYPES } from '@/features/listings/types';
import { useFilters } from '@/stores/filters';
import { colors, spacing } from '@/theme';

/** Round category icons (Room, Studio, Apartment…) like a food-app cuisine row. */
export function CategoryRail() {
  const { t } = useTranslation();
  const selected = useFilters((s) => s.propertyTypes);
  const toggle = useFilters((s) => s.togglePropertyType);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {PROPERTY_TYPES.map(({ value, icon }) => {
        const active = selected.includes(value);
        return (
          <Pressable
            key={value}
            testID={`category-${value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => toggle(value)}
            style={({ pressed }) => [styles.item, pressed && { transform: [{ scale: 0.95 }] }]}>
            <View style={[styles.circle, active && styles.circleActive]}>
              <Icon name={icon} size={26} color={active ? colors.textInverse : colors.text} />
            </View>
            <Text variant={active ? 'smallStrong' : 'small'} numberOfLines={1}>
              {t(`propertyType.${value}`)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  item: { alignItems: 'center', gap: 6, width: 72 },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: { backgroundColor: colors.brand },
});
