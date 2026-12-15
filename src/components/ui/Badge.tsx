import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Tone = 'brand' | 'accent' | 'neutral' | 'danger' | 'dark';

const tones: Record<Tone, { bg: string; fg: string }> = {
  brand: { bg: colors.brandSoft, fg: colors.brand },
  accent: { bg: colors.accentSoft, fg: '#8A6500' },
  neutral: { bg: colors.surface, fg: colors.textMuted },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  dark: { bg: 'rgba(17,17,17,0.78)', fg: colors.textInverse },
};

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon ? <Icon name={icon} size={12} color={t.fg} /> : null}
      <Text variant="caption" color={t.fg}>
        {label}
      </Text>
    </View>
  );
}

export function VerifiedBadge({ label }: { label: string }) {
  return <Badge label={label} tone="brand" icon="shield-checkmark" />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
});
