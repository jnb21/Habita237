/** Formatting helpers for prices (XAF / FCFA), distances and dates. */

/** 150000 -> "150 000 FCFA" (no decimals; FCFA has no minor unit in practice). */
export function formatXAF(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return '';
  const rounded = Math.round(amount);
  const grouped = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${rounded < 0 ? '-' : ''}${grouped} FCFA`;
}

/** Compact price for map pins: 25000 -> "25k", 1500000 -> "1,5M" (fr) / "1.5M" (en). */
export function formatCompactXAF(amount: number, locale: 'fr' | 'en' = 'fr'): string {
  const sep = locale === 'fr' ? ',' : '.';
  if (amount >= 1_000_000) {
    const v = Math.round(amount / 100_000) / 10;
    return `${String(v).replace('.', sep)}M`;
  }
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return String(amount);
}

/** 850 -> "850 m", 1234 -> "1.2 km" / "1,2 km". */
export function formatDistance(meters: number | null | undefined, locale: 'fr' | 'en' = 'fr'): string {
  if (meters == null) return '';
  if (meters < 1000) return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  const km = meters < 10_000 ? (meters / 1000).toFixed(1) : String(Math.round(meters / 1000));
  return `${locale === 'fr' ? km.replace('.', ',') : km} km`;
}

/** Straight-line distance in meters (haversine), used client-side before the server answers. */
export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatRelativeTime(iso: string, locale: 'fr' | 'en' = 'fr', now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  const fr = locale === 'fr';
  if (min < 1) return fr ? "à l'instant" : 'just now';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return fr ? `${d} j` : `${d} d`;
  return new Date(iso).toLocaleDateString(fr ? 'fr-CM' : 'en-GB', { day: 'numeric', month: 'short' });
}
