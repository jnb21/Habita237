import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { Badge, Button, EmptyState, Text } from '@/components/ui';
import { AdminCard, PersonBlock, Quote } from '@/features/trust/AdminParts';
import { useAdminReports, useResolveReport } from '@/features/trust/hooks';
import { colors, spacing } from '@/theme';

export default function AdminReports() {
  const { t } = useTranslation();
  const list = useAdminReports();
  const resolve = useResolveReport();
  const onError = () => Alert.alert(t('errors.generic'));

  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={(r) => r.id}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={list.isRefetching}
          onRefresh={() => {
            list.refetch();
          }}
          tintColor={colors.brand}
        />
      }
      ListEmptyComponent={
        list.isLoading ? undefined : <EmptyState icon="checkmark-done-outline" title={t('admin.none')} />
      }
      renderItem={({ item }) => {
        const busy = resolve.isPending && resolve.variables?.id === item.id;
        return (
          <AdminCard>
            <Badge label={t(`report.reason.${item.reason}`)} tone="danger" icon="flag" />
            {item.listing ? (
              <>
                <Text variant="heading">{item.listing.title}</Text>
                <Button
                  title={t('admin.listingLink')}
                  variant="ghost"
                  icon="open-outline"
                  onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.listing!.id } })}
                />
                <Text variant="small" muted>
                  {t('listing.publishedBy')}
                </Text>
                <PersonBlock person={item.listing.owner} createdAt={item.created_at} />
              </>
            ) : null}
            <Quote text={item.details} />
            <View style={styles.row}>
              <Button
                title={t('admin.dismiss')}
                variant="outline"
                disabled={busy}
                onPress={() => resolve.mutate({ id: item.id, status: 'dismissed' }, { onError })}
                style={styles.flex}
              />
              <Button
                title={t('admin.resolve')}
                variant="secondary"
                disabled={busy}
                onPress={() => resolve.mutate({ id: item.id, status: 'resolved' }, { onError })}
                style={styles.flex}
              />
            </View>
            <Button
              title={t('admin.archiveListing')}
              variant="danger"
              loading={busy}
              onPress={() => resolve.mutate({ id: item.id, status: 'resolved', archive: true }, { onError })}
            />
          </AdminCard>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
