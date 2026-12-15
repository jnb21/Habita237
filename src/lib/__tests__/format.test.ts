import { formatCompactXAF, formatDistance, formatRelativeTime, formatXAF, haversineMeters } from '../format';

const NNBSP = ' ';

describe('formatXAF', () => {
  it('groups thousands with a narrow no-break space', () => {
    expect(formatXAF(150000)).toBe(`150${NNBSP}000 FCFA`);
    expect(formatXAF(1500000)).toBe(`1${NNBSP}500${NNBSP}000 FCFA`);
    expect(formatXAF(900)).toBe('900 FCFA');
  });
  it('returns an empty string for missing amounts', () => {
    expect(formatXAF(null)).toBe('');
    expect(formatXAF(undefined)).toBe('');
  });
});

describe('formatCompactXAF', () => {
  it('shortens prices for map pins', () => {
    expect(formatCompactXAF(25000)).toBe('25k');
    expect(formatCompactXAF(1500000, 'fr')).toBe('1,5M');
    expect(formatCompactXAF(1500000, 'en')).toBe('1.5M');
    expect(formatCompactXAF(800)).toBe('800');
  });
});

describe('formatDistance', () => {
  it('rounds metres to 50 m with a 50 m minimum', () => {
    expect(formatDistance(12)).toBe('50 m');
    expect(formatDistance(173)).toBe('150 m');
  });
  it('uses one decimal under 10 km, in the locale format', () => {
    expect(formatDistance(1234, 'fr')).toBe('1,2 km');
    expect(formatDistance(1234, 'en')).toBe('1.2 km');
    expect(formatDistance(25_400)).toBe('25 km');
  });
});

describe('haversineMeters', () => {
  it('measures Akwa to Bonanjo (Douala) at roughly 1.5 km', () => {
    const d = haversineMeters({ lat: 4.0511, lng: 9.7004 }, { lat: 4.0435, lng: 9.6905 });
    expect(d).toBeGreaterThan(1000);
    expect(d).toBeLessThan(2500);
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-15T12:00:00Z');
  it('speaks French and English', () => {
    expect(formatRelativeTime('2026-12-15T11:59:40Z', 'fr', now)).toBe("à l'instant");
    expect(formatRelativeTime('2026-12-15T11:59:40Z', 'en', now)).toBe('just now');
    expect(formatRelativeTime('2026-12-15T11:30:00Z', 'en', now)).toBe('30 min');
    expect(formatRelativeTime('2026-12-13T12:00:00Z', 'fr', now)).toBe('2 j');
  });
});
