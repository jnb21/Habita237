import { telUrl, whatsappUrl } from '../contact';

describe('contact links', () => {
  it('builds a wa.me link with a URL-encoded message', () => {
    expect(whatsappUrl('+237 6 90 00 00 01')).toBe('https://wa.me/237690000001');
    expect(whatsappUrl('690000001', 'Bonjour, est-ce disponible ?')).toBe(
      'https://wa.me/237690000001?text=Bonjour%2C%20est-ce%20disponible%20%3F',
    );
  });
  it('builds tel: links', () => {
    expect(telUrl('690000001')).toBe('tel:+237690000001');
  });
  it('rejects invalid numbers', () => {
    expect(whatsappUrl('12345')).toBeNull();
    expect(telUrl('')).toBeNull();
  });
});
