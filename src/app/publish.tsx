import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, Icon, IconButton, Input, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { saveListing, setListingStatus, syncListingPhotos, type PhotoDraft } from '@/features/listings/api';
import { PinPicker } from '@/features/listings/components/PinPicker';
import {
  emptyListingForm,
  fromListingDetail,
  PUBLISH_STEPS,
  toListingInput,
  validateAll,
  validateStep,
  type FormErrors,
  type ListingFormValues,
  type PublishStep,
} from '@/features/listings/form';
import { listingKeys, useListingDetail } from '@/features/listings/hooks';
import { FieldError, OptionCard, Stepper } from '@/features/listings/publish/fields';
import {
  AMENITIES,
  PROPERTY_TYPES,
  STAY_TYPES,
  type ListingStatus,
  type StayType,
} from '@/features/listings/types';
import { useCities, useNeighbourhoods } from '@/features/location/api';
import { publicPhotoUrl } from '@/lib/supabase';
import { useLocationStore } from '@/stores/location';
import { colors, radius, spacing } from '@/theme';

const MAX_PHOTOS = 10;
const ADVANCE_OPTIONS = [0, 1, 2, 3, 6, 12];

type Patch = (patch: Partial<ListingFormValues>) => void;

/**
 * Publish wizard. `/publish` creates a listing, `/publish?id=…` edits one,
 * `/publish?hotel=1` lets an admin add an existing hotel (curated listing).
 */
export default function PublishRoute() {
  const { t } = useTranslation();
  const { id, hotel } = useLocalSearchParams<{ id?: string; hotel?: string }>();
  const { isPublisher, isAdmin } = useAuth();
  const origin = useLocationStore((s) => s.origin);
  const detail = useListingDetail(id);
  const curated = hotel === '1' && isAdmin;

  if (!isPublisher && !isAdmin) {
    return (
      <SafeAreaView style={styles.flex}>
        <Stack.Screen options={{ headerShown: false }} />
        <CloseBar title={t('publish.newTitle')} />
        <EmptyState
          icon="home-outline"
          title={t('account.becomePublisher')}
          message={t('publish.notPublisher')}
          actionLabel={t('publish.changeAccountType')}
          onAction={() => router.replace('/edit-profile')}
        />
      </SafeAreaView>
    );
  }

  if (id && !detail.data) {
    return (
      <SafeAreaView style={[styles.flex, styles.center]}>
        <Stack.Screen options={{ headerShown: false }} />
        {detail.isLoading ? (
          <ActivityIndicator color={colors.brand} />
        ) : (
          <EmptyState
            icon="alert-circle-outline"
            title={t('listing.notFound')}
            actionLabel={t('common.close')}
            onAction={() => router.back()}
          />
        )}
      </SafeAreaView>
    );
  }

  const initial = detail.data
    ? fromListingDetail(detail.data)
    : emptyListingForm({
        ...(curated ? { property_type: 'hotel', stay_types: ['short'] as StayType[] } : {}),
        ...(origin.cityId ? { city_id: origin.cityId, lat: origin.lat, lng: origin.lng } : {}),
      });

  return (
    <PublishForm
      key={id ?? 'new'}
      listingId={id}
      initialStatus={detail.data?.status ?? null}
      initial={initial}
      curated={curated || !!detail.data?.is_curated}
    />
  );
}

function PublishForm({
  listingId,
  initialStatus,
  initial,
  curated,
}: {
  listingId?: string;
  initialStatus: ListingStatus | null;
  initial: ListingFormValues;
  curated: boolean;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const [values, setValues] = useState(initial);
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState<ListingStatus | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  // After a first insert, retries must update the same row instead of creating a duplicate.
  const [savedId, setSavedId] = useState<string | undefined>(listingId);

  const step = PUBLISH_STEPS[stepIndex];
  const isLast = stepIndex === PUBLISH_STEPS.length - 1;
  const editing = !!listingId;
  const wasPublished = initialStatus === 'published';

  const set: Patch = (patch) => {
    setValues((v) => ({ ...v, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(patch)) delete next[key as keyof FormErrors];
      return next;
    });
  };

  const goTo = (index: number) => {
    setErrors({});
    setStepIndex(index);
  };

  const next = () => {
    const stepErrors = validateStep(step, values);
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    goTo(stepIndex + 1);
  };

  const submit = async (status: ListingStatus) => {
    if (!userId) return;
    const publishing = status === 'published';
    const invalid = validateAll(values, { publishing, requirePhotos: !curated });
    if (invalid) {
      setStepIndex(PUBLISH_STEPS.indexOf(invalid.step));
      setErrors(invalid.errors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    setSaving(status);
    try {
      const hasNewPhotos = values.photos.some((p) => p.kind === 'new');
      // Keep a new listing as a draft while its photos upload, so it never goes live half-empty.
      const firstStatus = publishing && hasNewPhotos && !wasPublished ? 'draft' : status;
      const id = await saveListing(toListingInput(values, firstStatus, { curated }), savedId);
      setSavedId(id);
      await syncListingPhotos(userId, id, values.photos, (done, total) =>
        setProgress(total ? { done, total } : null),
      );
      if (firstStatus !== status) await setListingStatus(id, status);
      await queryClient.invalidateQueries({ queryKey: listingKeys.all });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (publishing) {
        router.replace({ pathname: '/listing/[id]', params: { id } });
      } else {
        Alert.alert(t('publish.saved'));
        router.back();
      }
    } catch (error) {
      Alert.alert(t('errors.generic'), error instanceof Error ? error.message : undefined);
    } finally {
      setSaving(null);
      setProgress(null);
    }
  };

  const title =
    curated && !editing ? t('admin.addHotel') : editing ? t('publish.editTitle') : t('publish.newTitle');
  const stepTitles: Record<PublishStep, string> = {
    type: t('publish.stepType'),
    location: t('publish.stepLocation'),
    price: t('publish.stepPrice'),
    details: t('publish.stepDetails'),
    photos: t('publish.stepPhotos'),
  };

  const close = () => {
    if (saving) return;
    Alert.alert(t('publish.discardTitle'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('publish.discard'), style: 'destructive', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <CloseBar title={title} onClose={close} />

      {/* Progress: tap a segment to jump back (or anywhere when editing). */}
      <View style={styles.progress}>
        {PUBLISH_STEPS.map((s, i) => (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityLabel={stepTitles[s]}
            disabled={!editing && i > stepIndex}
            onPress={() => goTo(i)}
            style={[styles.segment, i <= stepIndex && styles.segmentDone]}
          />
        ))}
      </View>
      <View style={styles.stepHeader}>
        <Text variant="small" muted>
          {t('publish.step', { current: stepIndex + 1, total: PUBLISH_STEPS.length })}
        </Text>
        <Text variant="title">{stepTitles[step]}</Text>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {step === 'type' && <TypeStep values={values} set={set} errors={errors} curated={curated} />}
        {step === 'location' && <LocationStep values={values} set={set} errors={errors} />}
        {step === 'price' && <PriceStep values={values} set={set} errors={errors} />}
        {step === 'details' && <DetailsStep values={values} set={set} errors={errors} curated={curated} />}
        {step === 'photos' && <PhotosStep values={values} set={set} errors={errors} />}
      </ScrollView>

      <View style={styles.footer}>
        {progress ? (
          <Text variant="small" muted center>
            {t('publish.uploading', progress)}
          </Text>
        ) : null}
        <View style={styles.footerRow}>
          {isLast ? (
            <>
              {!wasPublished ? (
                <Button
                  title={t('publish.saveDraft')}
                  variant="outline"
                  onPress={() => submit('draft')}
                  loading={saving === 'draft'}
                  disabled={!!saving}
                  style={styles.flex}
                  testID="publish-save-draft"
                />
              ) : null}
              <Button
                title={wasPublished ? t('common.save') : t('publish.publishNow')}
                onPress={() => submit('published')}
                loading={saving === 'published'}
                disabled={!!saving}
                style={styles.flex}
                testID="publish-submit"
              />
            </>
          ) : (
            <>
              {stepIndex > 0 ? (
                <Button
                  title={t('common.back')}
                  variant="outline"
                  onPress={() => goTo(stepIndex - 1)}
                  style={styles.flex}
                />
              ) : null}
              <Button title={t('common.next')} onPress={next} style={styles.flex} testID="publish-next" />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

function CloseBar({ title, onClose }: { title: string; onClose?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.closeBar}>
      <IconButton
        name="close"
        accessibilityLabel={t('common.close')}
        onPress={onClose ?? (() => router.back())}
      />
      <Text variant="bodyStrong" numberOfLines={1} style={styles.closeTitle}>
        {title}
      </Text>
      <View style={{ width: 40 }} />
    </View>
  );
}

type StepProps = { values: ListingFormValues; set: Patch; errors: FormErrors };

function useErrorText(errors: FormErrors) {
  const { t } = useTranslation();
  return (field: keyof ListingFormValues) => {
    const key = errors[field];
    return key ? t(`publish.errors.${key}`) : undefined;
  };
}

function TypeStep({ values, set, errors, curated }: StepProps & { curated: boolean }) {
  const { t } = useTranslation();
  const err = useErrorText(errors);
  const toggleStay = (s: StayType) =>
    set({
      stay_types: values.stay_types.includes(s)
        ? values.stay_types.filter((x) => x !== s)
        : STAY_TYPES.filter((x) => x === s || values.stay_types.includes(x)),
    });

  return (
    <>
      <View style={styles.section}>
        <Text variant="subheading">{t('publish.propertyType')}</Text>
        <View style={styles.grid}>
          {PROPERTY_TYPES.filter((p) => !curated || p.value === 'hotel' || p.value === 'guesthouse').map(
            (p) => (
              <OptionCard
                key={p.value}
                compact
                icon={p.icon}
                label={t(`propertyType.${p.value}`)}
                selected={values.property_type === p.value}
                onPress={() => set({ property_type: p.value })}
                testID={`type-${p.value}`}
              />
            ),
          )}
        </View>
        <FieldError message={err('property_type')} />
      </View>
      <View style={styles.section}>
        <Text variant="subheading">{t('publish.stayTypes')}</Text>
        <Text variant="small" muted>
          {t('publish.stayTypesHint')}
        </Text>
        {STAY_TYPES.map((s) => (
          <OptionCard
            key={s}
            label={t(`stayType.${s}`)}
            hint={t(`stayTypeHint.${s}`)}
            selected={values.stay_types.includes(s)}
            onPress={() => toggleStay(s)}
            testID={`stay-${s}`}
          />
        ))}
        <FieldError message={err('stay_types')} />
      </View>
    </>
  );
}

function LocationStep({ values, set, errors }: StepProps) {
  const { t } = useTranslation();
  const err = useErrorText(errors);
  const cities = useCities();
  const neighbourhoods = useNeighbourhoods(values.city_id);
  const [locating, setLocating] = useState(false);
  const city = cities.data?.find((c) => c.id === values.city_id);
  const pin = values.lat != null && values.lng != null ? { lat: values.lat, lng: values.lng } : city;

  const pickCity = (id: string) => {
    const c = cities.data?.find((x) => x.id === id);
    set({ city_id: id, neighbourhood_id: null, ...(c ? { lat: c.lat, lng: c.lng } : {}) });
  };

  const pickNeighbourhood = (id: number) => {
    const n = neighbourhoods.data?.find((x) => x.id === id);
    const selected = values.neighbourhood_id === id;
    set({
      neighbourhood_id: selected ? null : id,
      ...(!selected && n?.lat != null && n.lng != null ? { lat: n.lat, lng: n.lng } : {}),
    });
  };

  const useMyPosition = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('publish.locationDenied'));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      set({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      Alert.alert(t('errors.generic'));
    } finally {
      setLocating(false);
    }
  };

  return (
    <>
      <View style={styles.section}>
        <Text variant="subheading">{t('publish.city')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(cities.data ?? []).map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              selected={values.city_id === c.id}
              onPress={() => pickCity(c.id)}
            />
          ))}
        </ScrollView>
        <FieldError message={err('city_id')} />
      </View>

      {values.city_id && (neighbourhoods.data?.length ?? 0) > 0 ? (
        <View style={styles.section}>
          <Text variant="subheading">{t('publish.neighbourhood')}</Text>
          <View style={styles.wrap}>
            {neighbourhoods.data!.map((n) => (
              <Chip
                key={n.id}
                label={n.name}
                selected={values.neighbourhood_id === n.id}
                onPress={() => pickNeighbourhood(n.id)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <Input
        label={t('publish.addressHint')}
        placeholder={t('publish.addressHintPlaceholder')}
        value={values.address_hint}
        onChangeText={(address_hint) => set({ address_hint })}
        maxLength={140}
      />

      {pin ? (
        <View style={styles.section}>
          <Text variant="subheading">{t('publish.pinTitle')}</Text>
          <Text variant="small" muted>
            {t('publish.pinHint')}
          </Text>
          <PinPicker lat={pin.lat} lng={pin.lng} onChange={(lat, lng) => set({ lat, lng })} />
          <Button
            title={t('publish.useMyLocation')}
            icon="navigate-outline"
            variant="secondary"
            onPress={useMyPosition}
            loading={locating}
          />
        </View>
      ) : null}
    </>
  );
}

function PriceStep({ values, set, errors }: StepProps) {
  const { t } = useTranslation();
  const err = useErrorText(errors);
  const short = values.stay_types.includes('short');
  const monthly = values.stay_types.includes('mid') || values.stay_types.includes('long');
  const digits = (s: string) => s.replace(/\D/g, '').slice(0, 9);

  return (
    <>
      {short ? (
        <Input
          label={t('publish.priceNight')}
          keyboardType="number-pad"
          value={values.price_night}
          onChangeText={(v) => set({ price_night: digits(v) })}
          error={err('price_night')}
          testID="price-night"
        />
      ) : null}
      {monthly ? (
        <>
          <Input
            label={t('publish.priceMonth')}
            keyboardType="number-pad"
            value={values.price_month}
            onChangeText={(v) => set({ price_month: digits(v) })}
            error={err('price_month')}
            testID="price-month"
          />
          <View style={styles.section}>
            <Text variant="bodyStrong">{t('publish.advanceMonths')}</Text>
            <View style={styles.wrap}>
              {ADVANCE_OPTIONS.map((n) => (
                <Chip
                  key={n}
                  label={String(n)}
                  selected={values.advance_months === String(n)}
                  onPress={() =>
                    set({ advance_months: values.advance_months === String(n) ? '' : String(n) })
                  }
                />
              ))}
            </View>
          </View>
          <Input
            label={t('publish.deposit')}
            keyboardType="number-pad"
            value={values.deposit_amount}
            onChangeText={(v) => set({ deposit_amount: digits(v) })}
            hint={t('common.optional')}
          />
        </>
      ) : null}
      <Input
        label={t('publish.availableFrom')}
        placeholder="2027-01-01"
        value={values.available_from}
        onChangeText={(v) => set({ available_from: v.replace(/[^\d-]/g, '').slice(0, 10) })}
        error={err('available_from')}
        hint={t('common.optional')}
        keyboardType="numbers-and-punctuation"
      />
    </>
  );
}

function DetailsStep({ values, set, errors, curated }: StepProps & { curated: boolean }) {
  const { t } = useTranslation();
  const err = useErrorText(errors);
  const toggleAmenity = (a: string) =>
    set({
      amenities: values.amenities.includes(a)
        ? values.amenities.filter((x) => x !== a)
        : [...values.amenities, a],
    });

  return (
    <>
      <Input
        label={curated ? t('admin.hotelName') : t('publish.title')}
        placeholder={t('publish.titlePlaceholder')}
        value={values.title}
        onChangeText={(title) => set({ title })}
        maxLength={90}
        error={err('title')}
        testID="listing-title"
      />
      <Input
        label={t('publish.description')}
        placeholder={t('publish.descriptionPlaceholder')}
        value={values.description}
        onChangeText={(description) => set({ description })}
        multiline
        maxLength={3000}
        style={styles.multiline}
      />
      <View>
        <Stepper
          label={t('publish.bedrooms')}
          value={values.bedrooms}
          onChange={(bedrooms) => set({ bedrooms })}
          decreaseLabel={t('publish.decrease')}
          increaseLabel={t('publish.increase')}
        />
        <Stepper
          label={t('publish.bathrooms')}
          value={values.bathrooms}
          onChange={(bathrooms) => set({ bathrooms })}
          decreaseLabel={t('publish.decrease')}
          increaseLabel={t('publish.increase')}
        />
        <View style={styles.switchRow}>
          <Text variant="bodyStrong" style={styles.flex}>
            {t('publish.furnished')}
          </Text>
          <Switch
            value={values.furnished}
            onValueChange={(furnished) => set({ furnished })}
            trackColor={{ true: colors.brand, false: colors.surfaceStrong }}
            thumbColor={colors.background}
          />
        </View>
      </View>
      <View style={styles.section}>
        <Text variant="subheading">{t('publish.amenities')}</Text>
        <View style={styles.wrap}>
          {AMENITIES.map((a) => (
            <Chip
              key={a.value}
              icon={a.icon}
              label={t(`amenities.${a.value}` as 'amenities.water')}
              selected={values.amenities.includes(a.value)}
              onPress={() => toggleAmenity(a.value)}
            />
          ))}
        </View>
      </View>
      {curated ? (
        <Input
          label={t('admin.hotelPhone')}
          prefix="+237"
          keyboardType="phone-pad"
          value={values.contact_phone}
          onChangeText={(contact_phone) => set({ contact_phone })}
          error={err('contact_phone')}
        />
      ) : null}
      <Input
        label={curated ? t('admin.hotelWhatsapp') : t('publish.contactWhatsapp')}
        prefix="+237"
        keyboardType="phone-pad"
        value={values.contact_whatsapp}
        onChangeText={(contact_whatsapp) => set({ contact_whatsapp })}
        hint={curated ? undefined : t('publish.contactWhatsappHint')}
        error={err('contact_whatsapp')}
      />
    </>
  );
}

function PhotosStep({ values, set, errors }: StepProps) {
  const { t } = useTranslation();
  const err = useErrorText(errors);
  const remaining = MAX_PHOTOS - values.photos.length;

  const add = async (source: 'library' | 'camera') => {
    if (remaining <= 0) return;
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return;
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        orderedSelection: true,
        quality: 1,
      });
    }
    if (result.canceled) return;
    const added: PhotoDraft[] = result.assets.slice(0, remaining).map((a) => ({ kind: 'new', uri: a.uri }));
    set({ photos: [...values.photos, ...added] });
  };

  const remove = (index: number) => set({ photos: values.photos.filter((_, i) => i !== index) });
  const makeCover = (index: number) =>
    set({ photos: [values.photos[index], ...values.photos.filter((_, i) => i !== index)] });

  return (
    <>
      <Text variant="small" muted>
        {t('publish.photosHint')}
      </Text>
      <View style={styles.photoGrid}>
        {values.photos.map((p, i) => (
          <PhotoTile
            key={p.kind === 'new' ? p.uri : p.id}
            photo={p}
            cover={i === 0}
            onRemove={() => remove(i)}
            onMakeCover={() => makeCover(i)}
          />
        ))}
      </View>
      <FieldError message={err('photos')} />
      {remaining > 0 ? (
        <View style={styles.footerRow}>
          <Button
            title={t('publish.addPhotos')}
            icon="images-outline"
            variant="secondary"
            onPress={() => add('library')}
            style={styles.flex}
          />
          <Button
            title={t('publish.takePhoto')}
            icon="camera-outline"
            variant="secondary"
            onPress={() => add('camera')}
            style={styles.flex}
          />
        </View>
      ) : null}
    </>
  );
}

function PhotoTile({
  photo,
  cover,
  onRemove,
  onMakeCover,
}: {
  photo: PhotoDraft;
  cover: boolean;
  onRemove: () => void;
  onMakeCover: () => void;
}) {
  const { t } = useTranslation();
  const uri = useMemo(() => (photo.kind === 'new' ? photo.uri : publicPhotoUrl(photo.path)), [photo]);
  return (
    <View style={styles.tile}>
      <Image
        source={uri ? { uri } : undefined}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('publish.removePhoto')}
        onPress={onRemove}
        hitSlop={8}
        style={styles.tileRemove}>
        <Icon name="close" size={16} color={colors.textInverse} />
      </Pressable>
      {cover ? (
        <View style={[styles.tileBadge, { backgroundColor: colors.brand }]}>
          <Text variant="caption" color={colors.textInverse}>
            {t('publish.cover')}
          </Text>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={onMakeCover} style={styles.tileBadge}>
          <Text variant="caption" color={colors.textInverse}>
            {t('publish.makeCover')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  closeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  closeTitle: { flex: 1, textAlign: 'center' },
  progress: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surfaceStrong },
  segmentDone: { backgroundColor: colors.brand },
  stepHeader: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.xs },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  section: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerRow: { flexDirection: 'row', gap: spacing.md },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  tileRemove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.overlay,
  },
});
