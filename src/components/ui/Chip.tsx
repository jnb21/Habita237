import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Chip({
  label,
  selected,
  onPress,
  icon,
  trailingIcon,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  trailingIcon?: IconName;
  testID?: string;
}) {
  const fg = selected ? colors.textInverse : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.idle,
        pressed && { opacity: 0.8 },
      ]}>
      {icon ? <Icon name={icon} size={15} color={fg} /> : null}
      <Text variant="smallStrong" color={fg}>
        {label}
      </Text>
      {trailingIcon ? <Icon name={trailingIcon} size={14} color={fg} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    height: 36,
    borderRadius: radius.pill,
  },
  idle: { backgroundColor: colors.surface },
  selected: { backgroundColor: colors.text },
});
