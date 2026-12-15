import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Badge, Icon, Text, type IconName } from '@/components/ui';
import { useAdminCounts } from '@/features/trust/hooks';
import { colors, radius, spacing } from '@/theme';

export default function AdminHome() {
  const { t } = useTranslation();
  const counts = useAdminCounts();
  const c = counts.data;

  const rows: { icon: IconName; label: string; count?: number; href: Href }[] = [
    {
      icon: 'shield-checkmark-outline',
      label: t('admin.verifications'),
      count: c?.verifications,
      href: '/admin/verifications',
    },
    { icon: 'flag-outline', label: t('admin.reports'), count: c?.reports, href: '/admin/reports' },
    { icon: 'key-outline', label: t('admin.claims'), count: c?.claims, href: '/admin/claims' },
    {
      icon: 'add-circle-outline',
      label: t('admin.addHotel'),
      href: { pathname: '/publish', params: { hotel: '1' } },
    },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={counts.isRefetching}
          onRefresh={() => {
            counts.refetch();
          }}
          tintColor={colors.brand}
        />
      }>
      {rows.map((r) => (
        <Pressable
          key={r.label}
          accessibilityRole="button"
          onPress={() => router.push(r.href)}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
          <Icon name={r.icon} size={22} color={colors.brand} />
          <Text variant="bodyStrong" style={styles.flex}>
            {r.label}
          </Text>
          {r.count ? <Badge label={t('admin.pendingCount', { count: r.count })} tone="accent" /> : null}
          <Icon name="chevron-forward" size={18} color={colors.textSubtle} />
        </Pressable>
      ))}
      <View style={styles.note}>
        <Text variant="small" muted>
          {t('admin.importNote')}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.sm },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  note: { paddingTop: spacing.lg },
});
