import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, RefreshControl, StyleSheet } from 'react-native';

import { Button, EmptyState, Text } from '@/components/ui';
import { AdminCard, DocumentLinks, PersonBlock, Quote, ReviewActions } from '@/features/trust/AdminParts';
import { useAdminClaims, useReviewClaim } from '@/features/trust/hooks';
import { colors, spacing } from '@/theme';

export default function AdminClaims() {
  const { t } = useTranslation();
  const list = useAdminClaims();
  const review = useReviewClaim();

  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={(c) => c.id}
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
          {item.listing ? (
            <>
              <Text variant="small" muted>
                {t('admin.claims')}
              </Text>
              <Text variant="heading">{item.listing.title}</Text>
              <Button
                title={t('admin.listingLink')}
                variant="ghost"
                icon="open-outline"
                onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.listing!.id } })}
              />
            </>
          ) : null}
          <PersonBlock person={item.claimant} createdAt={item.created_at} />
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
