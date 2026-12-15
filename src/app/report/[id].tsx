import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Input, Screen, Text } from '@/components/ui';
import { reportListing } from '@/features/listings/api';
import { OptionCard } from '@/features/listings/publish/fields';
import type { ReportReason } from '@/features/listings/types';
import { isDuplicateError } from '@/features/trust/api';
import { spacing } from '@/theme';

const REASONS: ReportReason[] = ['scam', 'wrong_info', 'unavailable', 'offensive', 'duplicate', 'other'];

export default function ReportScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!reason) return;
    setSending(true);
    try {
      await reportListing(id, reason, details);
      Alert.alert(t('report.thanks'));
      router.back();
    } catch (error) {
      Alert.alert(isDuplicateError(error) ? t('report.already') : t('errors.generic'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['bottom']}
      footer={
        <Button
          title={t('report.submit')}
          variant="danger"
          onPress={submit}
          disabled={!reason}
          loading={sending}
          testID="report-submit"
        />
      }>
      <Text variant="body" muted style={styles.intro}>
        {t('report.intro')}
      </Text>
      <View style={styles.list}>
        {REASONS.map((r) => (
          <OptionCard
            key={r}
            label={t(`report.reason.${r}`)}
            selected={reason === r}
            onPress={() => setReason(r)}
            testID={`reason-${r}`}
          />
        ))}
      </View>
      <Input
        placeholder={t('report.detailsPlaceholder')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
        style={styles.multiline}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: spacing.lg },
  list: { gap: spacing.sm },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
});
