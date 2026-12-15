import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, Button, Icon, Text, VerifiedBadge, type IconName } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { deleteMyAccount } from '@/features/profile/api';
import { formatCameroonPhone } from '@/lib/phone';
import { LANGUAGES, setAppLanguage, useAppLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

export default function AccountScreen() {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const { session, profile, isAdmin, isPublisher, signOut } = useAuth();

  const confirmDelete = () =>
    Alert.alert(t('account.deleteTitle'), t('account.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMyAccount();
            await signOut();
            Alert.alert(t('account.deleted'));
          } catch {
            Alert.alert(t('errors.generic'));
          }
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">{t('account.title')}</Text>

        {!session ? (
          <View style={styles.guest}>
            <Text variant="heading">{t('account.guestTitle')}</Text>
            <Text muted>{t('account.guestMessage')}</Text>
            <Button
              testID="account-sign-in"
              title={t('common.signIn')}
              onPress={() => router.push('/sign-in')}
            />
          </View>
        ) : profile ? (
          <View style={styles.profile}>
            <View style={styles.avatar}>
              <Text variant="heading" color={colors.brand}>
                {(profile.business_name || profile.full_name || '?').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text variant="subheading">{profile.business_name || profile.full_name}</Text>
              {profile.phone ? (
                <Text variant="small" muted>
                  {formatCameroonPhone(profile.phone)}
                </Text>
              ) : null}
              <View style={styles.badges}>
                <Badge label={t(`accountType.${profile.account_type}`)} />
                {profile.verification_status === 'verified' ? (
                  <VerifiedBadge label={t('common.verified')} />
                ) : null}
              </View>
            </View>
          </View>
        ) : null}

        {session ? (
          <View style={styles.group}>
            {isPublisher ? (
              <>
                <Row
                  icon="add-circle-outline"
                  label={t('account.publish')}
                  onPress={() => router.push('/publish')}
                  testID="row-publish"
                />
                <Row
                  icon="albums-outline"
                  label={t('account.myListings')}
                  onPress={() => router.push('/my-listings')}
                />
                <Row
                  icon="shield-checkmark-outline"
                  label={
                    profile?.verification_status === 'verified'
                      ? t('account.verifiedAccount')
                      : profile?.verification_status === 'pending'
                        ? t('account.verificationPending')
                        : profile?.verification_status === 'rejected'
                          ? t('account.verificationRejected')
                          : t('account.getVerified')
                  }
                  onPress={() => router.push('/verification')}
                />
              </>
            ) : (
              <Row
                icon="home-outline"
                label={t('account.becomePublisher')}
                onPress={() => router.push('/edit-profile')}
              />
            )}
            <Row
              icon="person-outline"
              label={t('account.editProfile')}
              onPress={() => router.push('/edit-profile')}
            />
            {isAdmin ? (
              <Row
                icon="construct-outline"
                label={t('account.admin')}
                onPress={() => router.push('/admin')}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.group}>
          <View style={styles.row}>
            <Icon name="language-outline" size={22} />
            <Text variant="bodyStrong" style={styles.flex}>
              {t('account.language')}
            </Text>
            <View style={styles.segment}>
              {LANGUAGES.map((l) => (
                <Pressable
                  key={l}
                  testID={`lang-${l}`}
                  onPress={() => setAppLanguage(l)}
                  style={[styles.segmentItem, lang === l && styles.segmentActive]}>
                  <Text variant="smallStrong" color={lang === l ? colors.textInverse : colors.text}>
                    {l.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Row
            icon="document-text-outline"
            label={t('account.terms')}
            onPress={() => router.push('/legal/terms')}
          />
          <Row
            icon="lock-closed-outline"
            label={t('account.privacy')}
            onPress={() => router.push('/legal/privacy')}
          />
        </View>

        {session ? (
          <View style={styles.group}>
            <Row icon="log-out-outline" label={t('common.signOut')} onPress={signOut} />
            <Row icon="trash-outline" label={t('account.deleteAccount')} onPress={confirmDelete} danger />
          </View>
        ) : null}

        <Text variant="small" muted center>
          {t('account.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  icon,
  label,
  onPress,
  danger,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
  testID?: string;
}) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={22} color={color} />
      <Text variant="bodyStrong" color={color} style={styles.flex}>
        {label}
      </Text>
      <Icon name="chevron-forward" size={18} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  guest: { gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  group: { borderRadius: radius.lg, backgroundColor: colors.surface, paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  flex: { flex: 1 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceStrong,
    borderRadius: radius.pill,
    padding: 3,
  },
  segmentItem: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.pill },
  segmentActive: { backgroundColor: colors.text },
});
