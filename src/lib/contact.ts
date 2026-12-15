import { CM_COUNTRY_CODE, toNationalNumber } from './phone';

/** WhatsApp deep link (works with the app or web WhatsApp). Number in international form without "+". */
export function whatsappUrl(phone: string, message?: string): string | null {
  const n = toNationalNumber(phone);
  if (!/^[236]\d{8}$/.test(n)) return null;
  const base = `https://wa.me/${CM_COUNTRY_CODE}${n}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function telUrl(phone: string): string | null {
  const n = toNationalNumber(phone);
  if (!/^[236]\d{8}$/.test(n)) return null;
  return `tel:+${CM_COUNTRY_CODE}${n}`;
}
