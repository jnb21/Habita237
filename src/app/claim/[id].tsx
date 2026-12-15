import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useListingDetail } from '@/features/listings/hooks';
import { isDuplicateError, submitHotelClaim, uploadPrivateDocs } from '@/features/trust/api';
import { DocsPicker } from '@/features/trust/DocsPicker';
import { colors, spacing } from '@/theme';

export default function ClaimHotelScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const listing = useListingDetail(id);
  const [docs, setDocs] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!userId) return;
    if (!docs.length) {
      setError(t('verification.needDocument'));
      return;
    }
    setSending(true);
    try {
      const paths = await uploadPrivateDocs(userId, `claims/${id}`, docs);
      await submitHotelClaim({ listing_id: id, document_paths: paths, note: note.trim() || null });
      Alert.alert(t('claim.submitted'));
      router.back();
    } catch (e) {
      Alert.alert(isDuplicateError(e) ? t('claim.already') : t('errors.generic'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['bottom']}
      footer={<Button title={t('claim.submit')} onPress={submit} loading={sending} testID="claim-submit" />}>
      <Text variant="body" style={styles.intro}>
        {t('claim.intro', { name: listing.data?.title ?? '' })}
      </Text>
      <View style={styles.section}>
        <Text variant="body" muted>
          {t('verification.docs.hotel')}
        </Text>
        <DocsPicker
          uris={docs}
          onChange={(next) => {
            setDocs(next);
            setError(undefined);
          }}
        />
        {error ? (
          <Text variant="small" color={colors.danger}>
            {error}
          </Text>
        ) : null}
      </View>
      <Input
        label={t('verification.note')}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1000}
        hint={t('common.optional')}
      />
      <Text variant="small" muted>
        {t('verification.privacy')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: spacing.lg },
  section: { gap: spacing.sm },
});
