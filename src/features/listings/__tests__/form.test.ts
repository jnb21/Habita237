import { emptyListingForm, parseAmount, toListingInput, validateAll, validateStep } from '../form';

const complete = emptyListingForm({
  property_type: 'studio',
  stay_types: ['short', 'long'],
  city_id: 'douala',
  lat: 4.05,
  lng: 9.7,
  price_night: '15 000',
  price_month: '120000',
  advance_months: '3',
  deposit_amount: '120000',
  title: 'Studio meublé à Akwa',
  contact_whatsapp: '6 90 00 00 01',
  photos: [{ kind: 'new', uri: 'file:///photo.jpg' }],
});

describe('publish form', () => {
  it('parses typed amounts', () => {
    expect(parseAmount('150 000')).toBe(150000);
    expect(parseAmount('150.000')).toBe(150000);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('0')).toBeNull();
  });

  it('asks for the price that matches each stay length', () => {
    const errors = validateStep('price', { ...complete, price_night: '', price_month: '' });
    expect(errors).toEqual({ price_night: 'priceNight', price_month: 'priceMonth' });
  });

  it('rejects impossible dates', () => {
    expect(validateStep('price', { ...complete, available_from: '2027-02-30' })).toEqual({
      available_from: 'date',
    });
    expect(validateStep('price', { ...complete, available_from: '2027-02-28' })).toEqual({});
  });

  it('needs a photo to publish, but not to save a draft or list a curated hotel', () => {
    const noPhotos = { ...complete, photos: [] };
    expect(validateAll(noPhotos, { publishing: true })?.step).toBe('photos');
    expect(validateAll(noPhotos, { publishing: false })).toBeNull();
    expect(validateAll(noPhotos, { publishing: true, requirePhotos: false })).toBeNull();
  });

  it('jumps back to the first step with a problem', () => {
    expect(validateAll({ ...complete, city_id: null, title: 'abc' })?.step).toBe('location');
  });

  it('builds the database row', () => {
    const input = toListingInput(complete, 'published');
    expect(input).toMatchObject({
      price_night: 15000,
      price_month: 120000,
      advance_months: 3,
      deposit_amount: 120000,
      contact_whatsapp: '+237690000001',
      status: 'published',
    });
    expect(input).not.toHaveProperty('is_curated');
  });

  it('drops monthly terms for short-stay only listings', () => {
    const input = toListingInput({ ...complete, stay_types: ['short'] }, 'draft');
    expect(input).toMatchObject({ price_month: null, advance_months: null, deposit_amount: null });
  });
});
