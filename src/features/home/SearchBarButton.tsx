import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { useFilters } from '@/stores/filters';
import { colors, radius, spacing } from '@/theme';

/** Looks like a search field, opens the full-screen search (fast find). */
export function SearchBarButton() {
  const { t } = useTranslation();
  const query = useFilters((s) => s.query);
  const setFilters = useFilters((s) => s.set);
  return (
    <View style={styles.wrap}>
      <Pressable
        testID="search-bar"
        accessibilityRole="search"
        onPress={() => router.push('/search')}
        style={({ pressed }) => [styles.bar, pressed && { opacity: 0.85 }]}>
        <Icon name="search" size={20} />
        <Text variant={query ? 'bodyStrong' : 'body'} muted={!query} numberOfLines={1} style={styles.text}>
          {query || t('home.searchPlaceholder')}
        </Text>
      </Pressable>
      {query ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.reset')}
          hitSlop={10}
          onPress={() => setFilters({ query: '' })}
          style={styles.clear}>
          <Icon name="close-circle" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    height: 48,
    paddingHorizontal: spacing.lg,
    paddingRight: 44,
  },
  text: { flex: 1 },
  clear: { position: 'absolute', right: spacing.md },
});
