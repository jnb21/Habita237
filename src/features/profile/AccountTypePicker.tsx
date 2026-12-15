import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import type { AccountType } from '@/features/listings/types';
import { colors, radius, spacing } from '@/theme';

const OPTIONS: { value: AccountType; icon: IconName }[] = [
  { value: 'seeker', icon: 'search' },
  { value: 'owner', icon: 'key-outline' },
  { value: 'agency', icon: 'briefcase-outline' },
  { value: 'manager', icon: 'document-text-outline' },
  { value: 'hotel', icon: 'bed-outline' },
];

export function AccountTypePicker({
  value,
  onChange,
}: {
  value: AccountType;
  onChange: (v: AccountType) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.list}>
      {OPTIONS.map((o) => {
        const selected = value === o.value;
        return (
          <Pressable
            key={o.value}
            testID={`account-type-${o.value}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[styles.option, selected && styles.selected]}>
            <View style={[styles.icon, selected && { backgroundColor: colors.brand }]}>
              <Icon name={o.icon} size={20} color={selected ? colors.textInverse : colors.text} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{t(`accountType.${o.value}`)}</Text>
              <Text variant="small" muted>
                {t(`accountTypeHint.${o.value}`)}
              </Text>
            </View>
            <Icon
              name={selected ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={selected ? colors.brand : colors.textSubtle}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  selected: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
});
