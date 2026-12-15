import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

/** "Bedrooms  (-) 2 (+)" */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 20,
  decreaseLabel,
  increaseLabel,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  return (
    <View style={styles.row}>
      <Text variant="bodyStrong" style={styles.flex}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decreaseLabel}
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={[styles.round, value <= min && styles.disabled]}>
        <Icon name="remove" size={20} />
      </Pressable>
      <Text variant="subheading" style={styles.value}>
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={increaseLabel}
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={[styles.round, value >= max && styles.disabled]}>
        <Icon name="add" size={20} />
      </Pressable>
    </View>
  );
}

/** Big selectable card used for property types and stay lengths. */
export function OptionCard({
  label,
  hint,
  icon,
  selected,
  onPress,
  testID,
  compact,
}: {
  label: string;
  hint?: string;
  icon?: Parameters<typeof Icon>[0]['name'];
  selected: boolean;
  onPress: () => void;
  testID?: string;
  compact?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact && styles.cardCompact,
        selected && styles.cardSelected,
        pressed && { opacity: 0.8 },
      ]}>
      {icon ? <Icon name={icon} size={24} color={selected ? colors.brand : colors.text} /> : null}
      <View style={styles.flex}>
        <Text variant="bodyStrong">{label}</Text>
        {hint ? (
          <Text variant="small" muted>
            {hint}
          </Text>
        ) : null}
      </View>
      {!compact ? (
        <Icon
          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
          size={22}
          color={selected ? colors.brand : colors.textSubtle}
        />
      ) : null}
    </Pressable>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text variant="small" color={colors.danger}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  value: { minWidth: 24, textAlign: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  cardCompact: { flexBasis: '47%', flexGrow: 1, paddingVertical: spacing.md },
  cardSelected: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
});
