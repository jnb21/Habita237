import { toE164, toNationalNumber } from '@/lib/phone';

import type { ListingInput, PhotoDraft } from './api';
import type { ListingDetail, ListingStatus, PropertyType, StayType } from './types';

/** Form state for the publish wizard. Numbers typed by the user are kept as strings until saving. */
export type ListingFormValues = {
  property_type: PropertyType | null;
  stay_types: StayType[];
  city_id: string | null;
  neighbourhood_id: number | null;
  address_hint: string;
  lat: number | null;
  lng: number | null;
  price_night: string;
  price_month: string;
  advance_months: string;
  deposit_amount: string;
  available_from: string;
  title: string;
  description: string;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  contact_whatsapp: string;
  contact_phone: string;
  photos: PhotoDraft[];
};

export const PUBLISH_STEPS = ['type', 'location', 'price', 'details', 'photos'] as const;
export type PublishStep = (typeof PUBLISH_STEPS)[number];

export type FormErrorKey =
  | 'propertyType'
  | 'stayTypes'
  | 'city'
  | 'priceNight'
  | 'priceMonth'
  | 'title'
  | 'whatsapp'
  | 'photos'
  | 'date';

export type FormErrors = Partial<Record<keyof ListingFormValues, FormErrorKey>>;

export function emptyListingForm(preset?: Partial<ListingFormValues>): ListingFormValues {
  return {
    property_type: null,
    stay_types: [],
    city_id: null,
    neighbourhood_id: null,
    address_hint: '',
    lat: null,
    lng: null,
    price_night: '',
    price_month: '',
    advance_months: '',
    deposit_amount: '',
    available_from: '',
    title: '',
    description: '',
    bedrooms: 1,
    bathrooms: 1,
    furnished: false,
    amenities: [],
    contact_whatsapp: '',
    contact_phone: '',
    photos: [],
    ...preset,
  };
}

/** "150 000" / "150.000" / "150000" -> 150000 ; empty or invalid -> null */
export function parseAmount(value: string): number | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const hasShort = (v: ListingFormValues) => v.stay_types.includes('short');
const hasMonthly = (v: ListingFormValues) => v.stay_types.includes('mid') || v.stay_types.includes('long');

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function validateStep(
  step: PublishStep,
  v: ListingFormValues,
  opts: { publishing?: boolean; requirePhotos?: boolean } = {},
): FormErrors {
  const e: FormErrors = {};
  switch (step) {
    case 'type':
      if (!v.property_type) e.property_type = 'propertyType';
      if (!v.stay_types.length) e.stay_types = 'stayTypes';
      break;
    case 'location':
      if (!v.city_id || v.lat == null || v.lng == null) e.city_id = 'city';
      break;
    case 'price':
      if (hasShort(v) && !parseAmount(v.price_night)) e.price_night = 'priceNight';
      if (hasMonthly(v) && !parseAmount(v.price_month)) e.price_month = 'priceMonth';
      if (v.available_from && !isValidDate(v.available_from)) e.available_from = 'date';
      break;
    case 'details': {
      const len = v.title.trim().length;
      if (len < 5 || len > 90) e.title = 'title';
      if (v.contact_whatsapp && !toE164(v.contact_whatsapp)) e.contact_whatsapp = 'whatsapp';
      if (v.contact_phone && !toE164(v.contact_phone)) e.contact_phone = 'whatsapp';
      break;
    }
    case 'photos':
      if (opts.publishing && opts.requirePhotos !== false && v.photos.length === 0) e.photos = 'photos';
      break;
  }
  return e;
}

/** Validates every step; returns the first step with errors (to jump back to it), or null. */
export function validateAll(
  v: ListingFormValues,
  opts: { publishing?: boolean; requirePhotos?: boolean } = {},
): { step: PublishStep; errors: FormErrors } | null {
  for (const step of PUBLISH_STEPS) {
    const errors = validateStep(step, v, opts);
    if (Object.keys(errors).length) return { step, errors };
  }
  return null;
}

export function toListingInput(
  v: ListingFormValues,
  status: ListingStatus,
  opts: { curated?: boolean } = {},
): ListingInput {
  const monthly = hasMonthly(v);
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    property_type: v.property_type!,
    stay_types: v.stay_types,
    price_night: hasShort(v) ? parseAmount(v.price_night) : null,
    price_month: monthly ? parseAmount(v.price_month) : null,
    advance_months:
      monthly && v.advance_months !== '' ? Math.min(24, parseInt(v.advance_months, 10) || 0) : null,
    deposit_amount: monthly ? parseAmount(v.deposit_amount) : null,
    bedrooms: v.bedrooms,
    bathrooms: v.bathrooms,
    furnished: v.furnished,
    amenities: v.amenities,
    city_id: v.city_id!,
    neighbourhood_id: v.neighbourhood_id,
    address_hint: v.address_hint.trim() || null,
    lat: v.lat!,
    lng: v.lng!,
    status,
    available_from: v.available_from || null,
    contact_whatsapp: v.contact_whatsapp ? toE164(v.contact_whatsapp) : null,
    ...(opts.curated
      ? { is_curated: true, contact_phone: v.contact_phone ? toE164(v.contact_phone) : null }
      : {}),
  };
}

export function fromListingDetail(d: ListingDetail): ListingFormValues {
  return emptyListingForm({
    property_type: d.property_type,
    stay_types: d.stay_types,
    city_id: d.city_id,
    neighbourhood_id: d.neighbourhood_id,
    address_hint: d.address_hint ?? '',
    lat: d.lat,
    lng: d.lng,
    price_night: d.price_night?.toString() ?? '',
    price_month: d.price_month?.toString() ?? '',
    advance_months: d.advance_months?.toString() ?? '',
    deposit_amount: d.deposit_amount?.toString() ?? '',
    available_from: d.available_from ?? '',
    title: d.title,
    description: d.description,
    bedrooms: d.bedrooms,
    bathrooms: d.bathrooms,
    furnished: d.furnished,
    amenities: d.amenities,
    contact_whatsapp: d.contact_whatsapp ? toNationalNumber(d.contact_whatsapp) : '',
    contact_phone: d.contact_phone ? toNationalNumber(d.contact_phone) : '',
    photos: d.photos.map((p) => ({ kind: 'existing' as const, id: p.id, path: p.path })),
  });
}
