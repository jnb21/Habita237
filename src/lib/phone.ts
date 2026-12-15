/**
 * Cameroon phone numbers: country code +237, then 9 digits.
 * Mobile numbers start with 6 (MTN, Orange, Nexttel, Camtel mobile); landlines with 2 or 3.
 */
export const CM_COUNTRY_CODE = '237';

/** Keep digits only and drop a leading 00237 / 237 so we get the 9-digit national number. */
export function toNationalNumber(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('00' + CM_COUNTRY_CODE)) digits = digits.slice(5);
  else if (digits.length === 12 && digits.startsWith(CM_COUNTRY_CODE)) digits = digits.slice(3);
  return digits;
}

export function isValidCameroonMobile(input: string): boolean {
  return /^6\d{8}$/.test(toNationalNumber(input));
}

export function isValidCameroonPhone(input: string): boolean {
  return /^[236]\d{8}$/.test(toNationalNumber(input));
}

/** E.164 format, e.g. +237690000001. Returns null when the number is not valid. */
export function toE164(input: string): string | null {
  const n = toNationalNumber(input);
  return isValidCameroonPhone(n) ? `+${CM_COUNTRY_CODE}${n}` : null;
}

/** Human format: +237 6 90 00 00 01 */
export function formatCameroonPhone(input: string): string {
  const n = toNationalNumber(input);
  if (n.length !== 9) return input;
  return `+237 ${n[0]} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 9)}`;
}

/** Progressive formatting while typing the 9 national digits: "6 90 00 00 01". */
export function formatAsYouType(input: string): string {
  const n = input.replace(/\D/g, '').slice(0, 9);
  const parts = [n.slice(0, 1), n.slice(1, 3), n.slice(3, 5), n.slice(5, 7), n.slice(7, 9)];
  return parts.filter(Boolean).join(' ');
}
