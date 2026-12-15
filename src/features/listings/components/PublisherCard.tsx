import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text, VerifiedBadge } from '@/components/ui';
import { useAppLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

import type { ListingDetail } from '../types';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function PublisherCard({ listing, signedIn }: { listing: ListingDetail; signedIn: boolean }) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const p = listing.publisher;

  if (listing.is_curated) {
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            <Icon name="key" size={22} color="#8A6500" />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">{t('listing.curatedTitle')}</Text>
            <Text variant="small" muted>
              {t('listing.curatedNote')}
            </Text>
          </View>
        </View>
        <Pressable
          testID="claim-hotel"
          onPress={() => router.push(signedIn ? `/claim/${listing.id}` : '/sign-in')}
          style={styles.claim}>
          <Icon name="business-outline" size={18} color={colors.brand} />
          <Text variant="smallStrong" color={colors.brand}>
            {t('listing.claimHotel')}
          </Text>
        </Pressable>
      </View>
    );
  }

  const name = p.business_name || p.full_name || '—';
  const since = new Date(p.member_since).toLocaleDateString(lang === 'fr' ? 'fr-CM' : 'en-GB', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text variant="subheading" color={colors.brand}>
            {initials(name)}
          </Text>
        </View>
        <View style={styles.flex}>
          <Text variant="caption" muted>
            {t('listing.publishedBy').toUpperCase()}
          </Text>
          <Text variant="bodyStrong">{name}</Text>
          <Text variant="small" muted>
            {t(`accountType.${p.account_type}`)} · {t('listing.memberSince', { date: since })}
          </Text>
        </View>
      </View>
      {p.verified ? <VerifiedBadge label={t('common.verified')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claim: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
