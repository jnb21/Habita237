import {
  formatAsYouType,
  formatCameroonPhone,
  isValidCameroonMobile,
  toE164,
  toNationalNumber,
} from '../phone';

describe('Cameroon phone numbers', () => {
  it.each([
    ['690000001', '690000001'],
    ['+237 6 90 00 00 01', '690000001'],
    ['00237690000001', '690000001'],
    ['237690000001', '690000001'],
  ])('reads %s as the national number', (input, expected) => {
    expect(toNationalNumber(input)).toBe(expected);
  });

  it('accepts 9-digit mobiles starting with 6 only', () => {
    expect(isValidCameroonMobile('690000001')).toBe(true);
    expect(isValidCameroonMobile('233000001')).toBe(false);
    expect(isValidCameroonMobile('69000000')).toBe(false);
  });

  it('formats to E.164, or null when invalid', () => {
    expect(toE164('6 90 00 00 01')).toBe('+237690000001');
    expect(toE164('233421234')).toBe('+237233421234');
    expect(toE164('12345')).toBeNull();
  });

  it('formats for display and while typing', () => {
    expect(formatCameroonPhone('+237690000001')).toBe('+237 6 90 00 00 01');
    expect(formatAsYouType('6900')).toBe('6 90 0');
    expect(formatAsYouType('6900000019999')).toBe('6 90 00 00 01');
  });
});
