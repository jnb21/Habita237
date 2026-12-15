import { parseCsv } from '../lib/csv';

describe('parseCsv', () => {
  it('reads a header row, quoted commas, escaped quotes and CRLF', () => {
    const csv = '﻿name,city,description\r\n"Hôtel A, B",Douala,"Le ""meilleur"""\r\n\r\nAuberge,Yaoundé,\n';
    expect(parseCsv(csv)).toEqual([
      { name: 'Hôtel A, B', city: 'Douala', description: 'Le "meilleur"' },
      { name: 'Auberge', city: 'Yaoundé', description: '' },
    ]);
  });

  it('keeps line breaks inside quotes and lower-cases headers', () => {
    expect(parseCsv('Name,Notes\nX,"line 1\nline 2"')).toEqual([{ name: 'X', notes: 'line 1\nline 2' }]);
  });

  it('returns nothing for an empty file', () => {
    expect(parseCsv('')).toEqual([]);
  });
});
