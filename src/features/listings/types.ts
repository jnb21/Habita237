import type { IconName } from '@/components/ui';
import type { Database } from '@/types/database';

type Enums = Database['public']['Enums'];
export type PropertyType = Enums['property_type'];
export type StayType = Enums['stay_type'];
export type ListingStatus = Enums['listing_status'];
export type AccountType = Enums['account_type'];
export type ReportReason = Enums['report_reason'];

/** One row of the search_listings RPC: everything a card or a map pin needs. */
export type ListingCard = Database['public']['Functions']['search_listings']['Returns'][number];

export type ListingPhoto = { id: string; path: string; position: number };

export type ListingPublisher = {
  id: string;
  full_name: string;
  business_name: string | null;
  account_type: AccountType;
  verified: boolean;
  avatar_path: string | null;
  member_since: string;
};

/** Shape returned by the get_listing_detail RPC (jsonb). */
export type ListingDetail = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  property_type: PropertyType;
  stay_types: StayType[];
  price_night: number | null;
  price_month: number | null;
  advance_months: number | null;
  deposit_amount: number | null;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  city_id: string;
  city_name: string;
  neighbourhood_id: number | null;
  neighbourhood_name: string | null;
  address_hint: string | null;
  lat: number;
  lng: number;
  status: ListingStatus;
  available_from: string | null;
  is_curated: boolean;
  contact_phone: string | null;
  contact_whatsapp: string | null;
  has_phone: boolean;
  has_whatsapp: boolean;
  published_at: string | null;
  updated_at: string;
  photos: ListingPhoto[];
  publisher: ListingPublisher;
};

export const PROPERTY_TYPES: { value: PropertyType; icon: IconName }[] = [
  { value: 'room', icon: 'bed-outline' },
  { value: 'studio', icon: 'cube-outline' },
  { value: 'apartment', icon: 'business-outline' },
  { value: 'house', icon: 'home-outline' },
  { value: 'villa', icon: 'leaf-outline' },
  { value: 'hotel', icon: 'key-outline' },
  { value: 'guesthouse', icon: 'storefront-outline' },
];

export const PROPERTY_TYPE_ICON = Object.fromEntries(PROPERTY_TYPES.map((p) => [p.value, p.icon])) as Record<
  PropertyType,
  IconName
>;

export const STAY_TYPES: StayType[] = ['short', 'mid', 'long'];

export const AMENITIES: { value: string; icon: IconName }[] = [
  { value: 'water', icon: 'water-outline' },
  { value: 'prepaid_meter', icon: 'flash-outline' },
  { value: 'generator', icon: 'battery-charging-outline' },
  { value: 'security', icon: 'shield-outline' },
  { value: 'fenced', icon: 'lock-closed-outline' },
  { value: 'parking', icon: 'car-outline' },
  { value: 'wifi', icon: 'wifi-outline' },
  { value: 'ac', icon: 'snow-outline' },
  { value: 'kitchen', icon: 'restaurant-outline' },
  { value: 'hot_water', icon: 'thermometer-outline' },
  { value: 'tv', icon: 'tv-outline' },
  { value: 'balcony', icon: 'sunny-outline' },
  { value: 'pool', icon: 'water' },
  { value: 'restaurant', icon: 'fast-food-outline' },
  { value: 'beach', icon: 'umbrella-outline' },
  { value: 'cleaning', icon: 'sparkles-outline' },
];

export const AMENITY_ICON = Object.fromEntries(AMENITIES.map((a) => [a.value, a.icon])) as Record<
  string,
  IconName
>;

/** Soft background colours for listings without photos, one per property type. */
export const PLACEHOLDER_COLORS: Record<PropertyType, [string, string]> = {
  room: ['#E8F1FB', '#2D6CB5'],
  studio: ['#EAF6EF', '#0B6E4F'],
  apartment: ['#F3EEFB', '#6941C6'],
  house: ['#FFF4E5', '#B54708'],
  villa: ['#E9F7F6', '#0E7C74'],
  hotel: ['#FDF0EE', '#B42318'],
  guesthouse: ['#FFF8DB', '#8A6500'],
};

/** Price shown on a card: per night for short stays, otherwise per month. */
export function primaryPrice(
  l: {
    price_night: number | null;
    price_month: number | null;
    stay_types: StayType[];
  },
  prefer?: 'night' | 'month' | null,
): { amount: number; unit: 'night' | 'month' } | null {
  if (prefer === 'night' && l.price_night) return { amount: l.price_night, unit: 'night' };
  if (prefer === 'month' && l.price_month) return { amount: l.price_month, unit: 'month' };
  const isShortOnly = l.stay_types.length === 1 && l.stay_types[0] === 'short';
  if ((isShortOnly || !l.price_month) && l.price_night) return { amount: l.price_night, unit: 'night' };
  if (l.price_month) return { amount: l.price_month, unit: 'month' };
  return null;
}

/** A curated hotel is listed by an admin: its "verified" flag is the admin's, not the hotel's. */
export function showsVerifiedBadge(l: { publisher_verified?: boolean | null; is_curated?: boolean | null }) {
  return Boolean(l.publisher_verified) && !l.is_curated;
}
