import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, Button, EmptyState, Icon, IconButton, Text, VerifiedBadge } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { HeartButton } from '@/features/listings/components/HeartButton';
import { LocationPreview } from '@/features/listings/components/LocationPreview';
import { PhotoGallery } from '@/features/listings/components/PhotoGallery';
import { PublisherCard } from '@/features/listings/components/PublisherCard';
import { useListingContactActions } from '@/features/listings/contact';
import { useListingDetail } from '@/features/listings/hooks';
import { AMENITY_ICON, primaryPrice, type ListingDetail } from '@/features/listings/types';
import { formatDistance, formatXAF, haversineMeters } from '@/lib/format';
import { useAppLanguage } from '@/lib/i18n';
import { useLocationStore } from '@/stores/location';
import { colors, radius, spacing } from '@/theme';

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: listing, isPending, isError, refetch } = useListingDetail(id);

  if (isPending) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.brand} />
      </SafeAreaView>
    );
  }
  if (isError || !listing) {
    return (
      <SafeAreaView style={styles.safe}>
        <IconButton
          name="arrow-back"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={styles.backInline}
        />
        <EmptyState
          icon="home-outline"
          title={t('listing.notFound')}
          actionLabel={isError ? t('common.retry') : undefined}
          onAction={isError ? () => refetch() : undefined}
        />
      </SafeAreaView>
    );
  }
  return <ListingView listing={listing} />;
}

function ListingView({ listing }: { listing: ListingDetail }) {
  const { t } = useTranslation();
  const lang = useAppLanguage();
  const insets = useSafeAreaInsets();
  const { userId } = useAuth();
  const origin = useLocationStore((s) => s.origin);
  const contact = useListingContactActions(listing);
  const [expanded, setExpanded] = useState(false);

  const isMine = userId === listing.owner_id;
  const price = primaryPrice(listing);
  const distance = formatDistance(haversineMeters(origin, listing), lang);
  const place = [listing.neighbourhood_name, listing.city_name].filter(Boolean).join(', ');
  const monthly = listing.stay_types.some((s) => s !== 'short');

  const share = () =>
    Share.share({
      message: t('listing.shareMessage', {
        title: listing.title,
        price: price
          ? `${formatXAF(price.amount)} ${price.unit === 'night' ? t('common.perNight') : t('common.perMonth')}`
          : '',
      }),
    });

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
        showsVerticalScrollIndicator={false}>
        <View>
          <PhotoGallery photos={listing.photos} propertyType={listing.property_type} height={320} />
          <View style={[styles.topActions, { top: insets.top + spacing.sm }]}>
            <IconButton
              name="arrow-back"
              accessibilityLabel={t('common.back')}
              onPress={() => router.back()}
              floating
            />
            <View style={styles.topRight}>
              <IconButton
                name="share-outline"
                accessibilityLabel={t('common.share')}
                onPress={share}
                floating
              />
              <HeartButton listingId={listing.id} size={40} />
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.badges}>
            <Badge label={t(`propertyType.${listing.property_type}`)} tone="neutral" />
            {listing.publisher.verified && !listing.is_curated ? (
              <VerifiedBadge label={t('common.verified')} />
            ) : null}
            {listing.furnished ? <Badge label={t('listing.furnished')} tone="accent" /> : null}
          </View>
          <Text variant="title">{listing.title}</Text>
          <View style={styles.placeRow}>
            <Icon name="location-outline" size={16} color={colors.textMuted} />
            <Text muted>
              {place}
              {origin.source === 'gps' ? ` · ${t('listing.away', { distance })}` : ''}
            </Text>
          </View>

          {/* Prices */}
          <View style={styles.priceBox}>
            {listing.price_night ? (
              <View style={styles.priceItem}>
                <Text variant="heading">{formatXAF(listing.price_night)}</Text>
                <Text variant="small" muted>
                  {t('common.perNight')} · {t('stayType.short')}
                </Text>
              </View>
            ) : null}
            {listing.price_month ? (
              <View style={styles.priceItem}>
                <Text variant="heading">{formatXAF(listing.price_month)}</Text>
                <Text variant="small" muted>
                  {t('common.perMonth')} ·{' '}
                  {listing.stay_types
                    .filter((s) => s !== 'short')
                    .map((s) => t(`stayType.${s}`))
                    .join(', ')}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Key facts */}
          <View style={styles.facts}>
            {listing.bedrooms > 0 ? (
              <Fact icon="bed-outline" label={t('listing.bedrooms', { count: listing.bedrooms })} />
            ) : null}
            <Fact icon="water-outline" label={t('listing.bathrooms', { count: listing.bathrooms })} />
            <Fact
              icon="cube-outline"
              label={listing.furnished ? t('listing.furnished') : t('listing.unfurnished')}
            />
            <Fact
              icon="calendar-outline"
              label={
                listing.available_from && new Date(listing.available_from) > new Date()
                  ? t('listing.availableFrom', {
                      date: new Date(listing.available_from).toLocaleDateString(
                        lang === 'fr' ? 'fr-CM' : 'en-GB',
                      ),
                    })
                  : t('listing.availableNow')
              }
            />
          </View>

          {/* Rental terms, as practised in Cameroon: months in advance + deposit */}
          {monthly && (listing.advance_months != null || listing.deposit_amount) ? (
            <Section title={t('listing.terms')}>
              <View style={styles.termRow}>
                <Icon name="cash-outline" size={18} color={colors.brand} />
                <Text>
                  {listing.advance_months
                    ? t('listing.advance', { count: listing.advance_months })
                    : t('listing.noAdvance')}
                </Text>
              </View>
              {listing.deposit_amount ? (
                <View style={styles.termRow}>
                  <Icon name="lock-closed-outline" size={18} color={colors.brand} />
                  <Text>{t('listing.deposit', { amount: formatXAF(listing.deposit_amount) })}</Text>
                </View>
              ) : null}
            </Section>
          ) : null}

          {listing.description ? (
            <Section title={t('listing.about')}>
              <Text numberOfLines={expanded ? undefined : 5}>{listing.description}</Text>
              {listing.description.length > 240 ? (
                <Pressable onPress={() => setExpanded((v) => !v)}>
                  <Text variant="smallStrong" color={colors.brand}>
                    {expanded ? '−' : '+'}
                  </Text>
                </Pressable>
              ) : null}
            </Section>
          ) : null}

          {listing.amenities.length ? (
            <Section title={t('listing.amenities')}>
              <View style={styles.amenities}>
                {listing.amenities.map((a) => (
                  <View key={a} style={styles.amenity}>
                    <Icon name={AMENITY_ICON[a] ?? 'checkmark-circle-outline'} size={18} />
                    <Text variant="small">
                      {t(`amenities.${a}` as 'amenities.wifi', { defaultValue: a })}
                    </Text>
                  </View>
                ))}
              </View>
            </Section>
          ) : null}

          <Section title={t('listing.location')}>
            <LocationPreview lat={listing.lat} lng={listing.lng} />
            <Text variant="small" muted>
              {[listing.address_hint, place].filter(Boolean).join(' · ')}
            </Text>
            <Text variant="small" muted>
              {t('listing.locationNote')}
            </Text>
          </Section>

          <PublisherCard listing={listing} signedIn={contact.signedIn} />

          {!isMine ? (
            <Pressable
              testID="report-listing"
              style={styles.report}
              onPress={() => router.push(contact.signedIn ? `/report/${listing.id}` : '/sign-in')}>
              <Icon name="flag-outline" size={16} color={colors.textMuted} />
              <Text variant="smallStrong" muted>
                {t('report.title')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      {/* Sticky contact bar */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + spacing.sm }]}>
        {isMine ? (
          <>
            <Text variant="bodyStrong" style={styles.flex}>
              {t('listing.yourListing')}
            </Text>
            <Button
              title={t('listing.manage')}
              icon="create-outline"
              size="md"
              onPress={() => router.push({ pathname: '/publish', params: { id: listing.id } })}
            />
          </>
        ) : (
          <>
            <View style={styles.flex}>
              {price ? (
                <>
                  <Text variant="bodyStrong" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {formatXAF(price.amount)}
                  </Text>
                  <Text variant="small" muted>
                    {price.unit === 'night' ? t('common.perNight') : t('common.perMonth')}
                  </Text>
                </>
              ) : null}
            </View>
            {listing.has_phone ? (
              <IconButton
                testID="contact-call"
                name="call"
                accessibilityLabel={t('common.call')}
                onPress={contact.call}
                background={colors.surface}
                size={48}
              />
            ) : null}
            {contact.canMessage ? (
              <IconButton
                testID="contact-message"
                name="chatbubble-ellipses"
                accessibilityLabel={t('common.message')}
                onPress={contact.messaging ? undefined : contact.message}
                background={colors.surface}
                size={48}
              />
            ) : null}
            {listing.has_whatsapp ? (
              <Button
                testID="contact-whatsapp"
                title={t('common.whatsapp')}
                icon="logo-whatsapp"
                variant="whatsapp"
                size="md"
                onPress={contact.whatsapp}
              />
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="heading">{title}</Text>
      {children}
    </View>
  );
}

function Fact({ icon, label }: { icon: React.ComponentProps<typeof Icon>['name']; label: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={18} color={colors.textMuted} />
      <Text variant="small">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  backInline: { margin: spacing.lg },
  topActions: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  topRight: { flexDirection: 'row', gap: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.lg },
  badges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: -spacing.sm },
  priceBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  priceItem: { gap: 2, minWidth: 140 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  section: { gap: spacing.md, paddingTop: spacing.sm },
  termRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  amenity: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  report: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'center',
    padding: spacing.sm,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  flex: { flex: 1 },
});
