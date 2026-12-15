import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, Icon, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useConversations } from '@/features/chat/hooks';
import { ListingImage } from '@/features/listings/components/ListingImage';
import { formatRelativeTime } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

export default function MessagesScreen() {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const { session } = useAuth();
  const { data, isPending, refetch, isRefetching } = useConversations();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text variant="title" style={styles.title}>
        {t('chat.title')}
      </Text>
      {!session ? (
        <EmptyState
          icon="chatbubbles-outline"
          title={t('chat.empty')}
          message={t('errors.signInRequired')}
          actionLabel={t('common.signIn')}
          onAction={() => router.push('/sign-in')}
        />
      ) : isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxxl }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => c.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <EmptyState icon="chatbubbles-outline" title={t('chat.empty')} message={t('chat.emptyMessage')} />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Pressable
              testID={`conversation-${item.id}`}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
              onPress={() => router.push(`/chat/${item.id}`)}>
              <ListingImage
                path={item.cover_path}
                propertyType="apartment"
                style={styles.thumb}
                iconSize={22}
              />
              <View style={styles.body}>
                <View style={styles.line}>
                  <Text variant="bodyStrong" numberOfLines={1} style={styles.flex}>
                    {item.other_business_name || item.other_name || '—'}
                  </Text>
                  {item.other_verified ? (
                    <Icon name="shield-checkmark" size={14} color={colors.brand} />
                  ) : null}
                  <Text variant="small" muted>
                    {formatRelativeTime(item.last_message_at ?? item.created_at, lang)}
                  </Text>
                </View>
                <Text variant="small" muted numberOfLines={1}>
                  {item.listing_title}
                </Text>
                <View style={styles.line}>
                  <Text
                    variant={item.unread ? 'smallStrong' : 'small'}
                    muted={!item.unread}
                    numberOfLines={1}
                    style={styles.flex}>
                    {item.last_message_preview ?? ''}
                  </Text>
                  {item.unread ? <View style={styles.dot} /> : null}
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  title: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  thumb: { width: 60, height: 60, borderRadius: radius.md },
  body: { flex: 1, gap: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 92 },
});
