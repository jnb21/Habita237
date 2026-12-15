import { useTranslation } from 'react-i18next';
import { Alert, FlatList, RefreshControl, StyleSheet } from 'react-native';

import { EmptyState } from '@/components/ui';
import { AdminCard, DocumentLinks, PersonBlock, Quote, ReviewActions } from '@/features/trust/AdminParts';
import { useAdminVerifications, useReviewVerification } from '@/features/trust/hooks';
import { colors, spacing } from '@/theme';

export default function AdminVerifications() {
  const { t } = useTranslation();
  const list = useAdminVerifications();
  const review = useReviewVerification();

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
      renderItem={({ item }) => (
        <AdminCard>
          <PersonBlock person={item.user} createdAt={item.created_at} />
          <Quote text={item.note} />
          <DocumentLinks paths={item.document_paths} />
          <ReviewActions
            busy={review.isPending && review.variables?.id === item.id}
            onReview={(approve, note) =>
              review.mutate(
                { id: item.id, approve, note },
                { onError: () => Alert.alert(t('errors.generic')) },
              )
            }
          />
        </AdminCard>
      )}
    />
  );
}

const styles = StyleSheet.create({ content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 } });
