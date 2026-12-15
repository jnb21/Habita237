import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/ui';
import { useFavoriteIds, useToggleFavorite } from '@/features/favorites/hooks';
import { colors, shadow } from '@/theme';

export function HeartButton({ listingId, size = 34 }: { listingId: string; size?: number }) {
  const { t } = useTranslation();
  const saved = useFavoriteIds().data?.includes(listingId) ?? false;
  const toggle = useToggleFavorite();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('tabs.saved')}
      accessibilityState={{ selected: saved }}
      hitSlop={10}
      onPress={() => toggle(listingId, saved)}
      style={({ pressed }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { transform: [{ scale: 0.9 }] },
      ]}>
      <Icon
        name={saved ? 'heart' : 'heart-outline'}
        size={size * 0.56}
        color={saved ? colors.danger : colors.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
});
