import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Badge, Button, Input, Text } from '@/components/ui';
import { formatCameroonPhone } from '@/lib/phone';
import { formatRelativeTime } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

import { signedDocUrl } from './api';

export type Person = {
  full_name: string;
  business_name: string | null;
  phone: string | null;
  account_type: string;
  verification_status: string;
} | null;

export function AdminCard({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function PersonBlock({ person, createdAt }: { person: Person; createdAt: string }) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  if (!person) return null;
  return (
    <View style={styles.person}>
      <Text variant="subheading">{person.business_name || person.full_name}</Text>
      {person.business_name ? <Text variant="small">{person.full_name}</Text> : null}
      <View style={styles.row}>
        <Badge label={t(`accountType.${person.account_type}` as 'accountType.owner')} />
        {person.phone ? (
          <Text variant="small" muted>
            {formatCameroonPhone(person.phone)}
          </Text>
        ) : null}
        <Text variant="small" muted>
          · {formatRelativeTime(createdAt, lang)}
        </Text>
      </View>
    </View>
  );
}

/** Opens each private document through a 5-minute signed link. */
export function DocumentLinks({ paths }: { paths: string[] }) {
  const { t } = useTranslation();
  const open = async (path: string) => {
    try {
      await WebBrowser.openBrowserAsync(await signedDocUrl(path));
    } catch {
      Alert.alert(t('errors.generic'));
    }
  };
  if (!paths.length) return null;
  return (
    <View style={styles.row}>
      {paths.map((p, i) => (
        <Button
          key={p}
          title={t('admin.openDocument', { index: i + 1 })}
          icon="document-text-outline"
          variant="secondary"
          onPress={() => open(p)}
        />
      ))}
    </View>
  );
}

/** Optional note + Approve / Decline. */
export function ReviewActions({
  onReview,
  busy,
}: {
  onReview: (approve: boolean, note: string) => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  return (
    <View style={styles.actions}>
      <Input placeholder={t('verification.note')} value={note} onChangeText={setNote} maxLength={1000} />
      <View style={styles.row}>
        <Button
          title={t('admin.reject')}
          variant="outline"
          onPress={() => onReview(false, note)}
          disabled={busy}
          style={styles.flex}
        />
        <Button
          title={t('admin.approve')}
          onPress={() => onReview(true, note)}
          loading={busy}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

export function Quote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={styles.quote}>
      <Text variant="small">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  person: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  actions: { gap: spacing.sm },
  flex: { flex: 1 },
  quote: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.border,
  },
});
