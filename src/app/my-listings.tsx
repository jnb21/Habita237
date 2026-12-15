import { router, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { Badge, Button, EmptyState, IconButton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import type { MyListing } from '@/features/listings/api';
import { ListingImage } from '@/features/listings/components/ListingImage';
import { PriceText } from '@/features/listings/components/PriceText';
import { useDeleteListingMutation, useListingStatusMutation, useMyListings } from '@/features/listings/hooks';
import type { ListingStatus } from '@/features/listings/types';
import { colors, radius, spacing } from '@/theme';

const STATUS_TONE: Record<ListingStatus, 'neutral' | 'brand' | 'accent'> = {
  draft: 'accent',
  published: 'brand',
  archived: 'neutral',
};

export default function MyListingsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const listings = useMyListings(userId);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              name="add"
              accessibilityLabel={t('account.publish')}
              onPress={() => router.push('/publish')}
              testID="my-listings-add"
            />
          ),
        }}
      />
      <FlatList
        data={listings.data ?? []}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <MyListingItem listing={item} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={listings.isRefetching}
            onRefresh={() => {
              listings.refetch();
            }}
            tintColor={colors.brand}
          />
        }
        ListEmptyComponent={
          listings.isLoading ? (
            <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxxl }} />
          ) : (
            <EmptyState
              icon="home-outline"
              title={t('myListings.empty')}
              message={t('myListings.emptyMessage')}
              actionLabel={t('account.publish')}
              onAction={() => router.push('/publish')}
            />
          )
        }
      />
    </>
  );
}

function MyListingItem({ listing }: { listing: MyListing }) {
  const { t } = useTranslation();
  const status = useListingStatusMutation();
  const remove = useDeleteListingMutation();
  const busy = status.isPending || remove.isPending;

  const confirmDelete = () =>
    Alert.alert(t('myListings.deleteTitle'), t('myListings.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => remove.mutate(listing.id, { onError: () => Alert.alert(t('errors.generic')) }),
      },
    ]);

  const toggleArchived = () =>
    status.mutate(
      { id: listing.id, status: listing.status === 'published' ? 'archived' : 'published' },
      { onError: () => Alert.alert(t('errors.generic')) },
    );

  return (
    <View style={[styles.item, busy && { opacity: 0.5 }]} testID={`my-listing-${listing.id}`}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
        style={styles.row}>
        <ListingImage
          path={listing.cover_path}
          propertyType={listing.property_type}
          style={styles.thumb}
          iconSize={24}
        />
        <View style={styles.body}>
          <Badge label={t(`myListings.status.${listing.status}`)} tone={STATUS_TONE[listing.status]} />
          <Text variant="bodyStrong" numberOfLines={2}>
            {listing.title}
          </Text>
          {listing.city_name ? (
            <Text variant="small" muted>
              {listing.city_name}
            </Text>
          ) : null}
          <PriceText listing={listing} variant="smallStrong" />
        </View>
      </Pressable>
      <View style={styles.actions}>
        <Button
          title={t('common.edit')}
          icon="create-outline"
          variant="secondary"
          onPress={() => router.push({ pathname: '/publish', params: { id: listing.id } })}
          style={styles.action}
          disabled={busy}
        />
        {listing.status !== 'draft' ? (
          <Button
            title={listing.status === 'published' ? t('myListings.markRented') : t('myListings.republish')}
            variant="secondary"
            onPress={toggleArchived}
            style={styles.action}
            disabled={busy}
          />
        ) : null}
        <IconButton
          name="trash-outline"
          color={colors.danger}
          accessibilityLabel={t('common.delete')}
          onPress={confirmDelete}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, flexGrow: 1 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.lg },
  item: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  thumb: { width: 96, height: 96, borderRadius: radius.md },
  body: { flex: 1, gap: spacing.xs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  action: { flex: 1 },
});
