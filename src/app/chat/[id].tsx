import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, Icon, IconButton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import type { Message } from '@/features/chat/api';
import { useConversation, useMessages, useSendMessage } from '@/features/chat/hooks';
import { ListingImage } from '@/features/listings/components/ListingImage';
import { useAppLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

export default function ChatScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const conversation = useConversation(id);
  const messages = useMessages(id);
  const send = useSendMessage(id);
  const [draft, setDraft] = useState('');
  const lang = useAppLanguage();

  const items = useMemo(() => messages.data?.pages.flat() ?? [], [messages.data]);
  const c = conversation.data;
  const otherName = c ? c.other_business_name || c.other_name : '';

  const submit = () => {
    const body = draft.trim();
    if (!body || send.isPending) return;
    setDraft('');
    send.mutate(body, { onError: () => setDraft(body) });
  };

  if (!conversation.isLoading && !c) {
    return (
      <EmptyState
        icon="chatbubbles-outline"
        title={t('errors.generic')}
        actionLabel={t('common.back')}
        onAction={() => router.back()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <View style={styles.headerTitle}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {otherName}
              </Text>
              {c?.other_verified ? <Icon name="shield-checkmark" size={16} color={colors.brand} /> : null}
            </View>
          ),
        }}
      />

      {c ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/listing/[id]', params: { id: c.listing_id } })}
          style={styles.listingStrip}>
          <ListingImage
            path={c.cover_path}
            propertyType={c.property_type}
            style={styles.thumb}
            iconSize={18}
          />
          <View style={styles.flex}>
            <Text variant="caption" muted>
              {t('chat.openListing')}
            </Text>
            <Text variant="smallStrong" numberOfLines={1}>
              {c.listing_title}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.textSubtle} />
        </Pressable>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
        <FlatList
          inverted
          data={items}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => (
            <MessageBubble
              message={item}
              mine={item.sender_id === userId}
              showDay={index === items.length - 1 || !sameDay(item.created_at, items[index + 1].created_at)}
              lang={lang}
            />
          )}
          onEndReached={() => {
            if (messages.hasNextPage && !messages.isFetchingNextPage) messages.fetchNextPage();
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            <View style={styles.safety}>
              <Icon name="shield-half-outline" size={16} color="#8A6500" />
              <Text variant="small" color="#8A6500" style={styles.flex}>
                {t('chat.safety')}
              </Text>
            </View>
          }
          ListEmptyComponent={
            messages.isLoading ? (
              <ActivityIndicator color={colors.brand} style={{ margin: spacing.xl }} />
            ) : undefined
          }
        />

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t('chat.placeholder')}
            placeholderTextColor={colors.textSubtle}
            multiline
            maxLength={2000}
            style={styles.input}
            testID="chat-input"
          />
          <IconButton
            name="send"
            color={colors.textInverse}
            background={draft.trim() ? colors.brand : colors.surfaceStrong}
            accessibilityLabel={t('common.send')}
            onPress={submit}
            testID="chat-send"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MessageBubble({
  message,
  mine,
  showDay,
  lang,
}: {
  message: Message;
  mine: boolean;
  showDay: boolean;
  lang: string;
}) {
  const { t } = useTranslation();
  const date = new Date(message.created_at);
  const time = date.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  const day = isToday(date)
    ? t('chat.today')
    : date.toLocaleDateString(lang, { day: 'numeric', month: 'long' });
  return (
    <View>
      {showDay ? (
        <Text variant="caption" muted center style={styles.day}>
          {day}
        </Text>
      ) : null}
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Text color={mine ? colors.textInverse : colors.text}>{message.body}</Text>
        <Text
          variant="caption"
          color={mine ? 'rgba(255,255,255,0.75)' : colors.textSubtle}
          style={styles.time}>
          {time}
        </Text>
      </View>
    </View>
  );
}

function sameDay(a: string, b: string) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function isToday(d: Date) {
  return d.toDateString() === new Date().toDateString();
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: 240 },
  listingStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  thumb: { width: 40, height: 40, borderRadius: radius.sm },
  list: { padding: spacing.lg, gap: spacing.xs },
  safety: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    marginBottom: spacing.md,
  },
  day: { marginVertical: spacing.md },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    borderRadius: radius.lg,
    marginVertical: 2,
  },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.brand, borderBottomRightRadius: radius.sm },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderBottomLeftRadius: radius.sm },
  time: { alignSelf: 'flex-end', marginTop: 2, fontWeight: '400' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 15,
    outlineWidth: 0,
  },
});
