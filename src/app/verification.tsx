import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { Button, EmptyState, Icon, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { submitVerification, uploadPrivateDocs } from '@/features/trust/api';
import { DocsPicker } from '@/features/trust/DocsPicker';
import { trustKeys, useLatestVerification } from '@/features/trust/hooks';
import { colors, radius, spacing } from '@/theme';

export default function VerificationScreen() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { userId, profile, refreshProfile } = useAuth();
  const latest = useLatestVerification(userId);
  const [docs, setDocs] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);

  if (!profile || latest.isLoading) {
    return <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxxl }} />;
  }

  const status = profile.verification_status;
  const type = profile.account_type;

  if (type === 'seeker') {
    return (
      <EmptyState
        icon="shield-outline"
        title={t('verification.title')}
        message={t('publish.notPublisher')}
        actionLabel={t('publish.changeAccountType')}
        onAction={() => router.replace('/edit-profile')}
      />
    );
  }
  if (status === 'verified') {
    return (
      <EmptyState
        icon="shield-checkmark"
        title={t('verification.verifiedTitle')}
        message={t('verification.intro')}
      />
    );
  }
  if (status === 'pending') {
    return (
      <EmptyState
        icon="hourglass-outline"
        title={t('verification.pendingTitle')}
        message={t('verification.pendingMessage')}
      />
    );
  }

  const submit = async () => {
    if (!userId) return;
    if (!docs.length) {
      setError(t('verification.needDocument'));
      return;
    }
    setSending(true);
    try {
      const paths = await uploadPrivateDocs(userId, 'verification', docs);
      await submitVerification({
        account_type: type,
        business_name: profile.business_name,
        document_paths: paths,
        note: note.trim() || null,
      });
      await Promise.all([
        refreshProfile(),
        qc.invalidateQueries({ queryKey: trustKeys.myVerification(userId) }),
      ]);
      Alert.alert(t('verification.submitted'));
      router.back();
    } catch {
      Alert.alert(t('errors.generic'));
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
          title={t('verification.submit')}
          onPress={submit}
          loading={sending}
          testID="verification-submit"
        />
      }>
      {status === 'rejected' ? (
        <View style={[styles.banner, styles.bannerDanger]}>
          <Icon name="alert-circle-outline" size={18} color={colors.danger} />
          <View style={styles.flex}>
            <Text variant="bodyStrong" color={colors.danger}>
              {t('verification.rejectedTitle')}
            </Text>
            {latest.data?.review_note ? <Text variant="small">{latest.data.review_note}</Text> : null}
          </View>
        </View>
      ) : null}

      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Icon name="shield-checkmark" size={28} color={colors.brand} />
        </View>
        <Text variant="body">{t('verification.intro')}</Text>
      </View>

      <View style={styles.section}>
        <Text variant="subheading">{t(`accountType.${type}`)}</Text>
        <Text variant="body" muted>
          {t(`verification.docs.${type}`)}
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

      <View style={styles.banner}>
        <Icon name="lock-closed-outline" size={16} color={colors.textMuted} />
        <Text variant="small" muted style={styles.flex}>
          {t('verification.privacy')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', paddingTop: spacing.lg },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: spacing.sm },
  banner: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  bannerDanger: { backgroundColor: colors.dangerSoft, marginTop: spacing.lg },
});
