import { formatDecimal, formatEur, parseLocaleNumber } from './locale-number';

const NBSP = ' ';

describe('parseLocaleNumber', () => {
  it.each([
    ['en', '250,000', 250_000],
    ['en', '250000', 250_000],
    ['en', '3.5', 3.5],
    ['en', '1,234,567.89', 1_234_567.89],
    ['en', '-2', -2],
    ['it', '250.000', 250_000],
    ['it', '3,5', 3.5],
    ['it', '1000', 1_000],
    ['it', '3.500', 3_500],
    ['it', '1.234.567,89', 1_234_567.89],
  ] as const)('reads %s "%s" as %d', (lang, text, value) => {
    expect(parseLocaleNumber(text, lang)).toMatchObject({ ok: true, value });
  });

  it('ignores surrounding spaces', () => {
    expect(parseLocaleNumber('  3,5\t', 'it')).toMatchObject({ ok: true, value: 3.5 });
    expect(parseLocaleNumber(' 100,000 ', 'en')).toMatchObject({ ok: true, value: 100_000 });
  });

  it.each([
    ['it', '3.5'],
    ['en', '3,5'],
    ['en', '12a'],
    ['it', '12a'],
    ['en', '1,00,000'],
    ['en', '1,0000'],
    ['en', ''],
    ['en', '   '],
    ['en', '1.2.3'],
    ['en', '3.'],
    ['en', '.5'],
    ['en', '1e3'],
    ['en', '+3'],
    ['en', '1 000'],
  ] as const)('rejects %s "%s"', (lang, text) => {
    expect(parseLocaleNumber(text, lang)).toEqual({ ok: false });
  });

  it('counts decimal places from the text', () => {
    expect(parseLocaleNumber('3', 'en')).toMatchObject({ decimals: 0 });
    expect(parseLocaleNumber('3.10', 'en')).toMatchObject({ decimals: 2 });
    expect(parseLocaleNumber('1.000,555', 'it')).toMatchObject({ value: 1_000.555, decimals: 3 });
    expect(parseLocaleNumber('0.1234', 'en')).toMatchObject({ decimals: 4 });
  });

  it('gives the canonical text: `.` decimal separator, no grouping, decimals kept', () => {
    expect(parseLocaleNumber('100.000', 'it')).toMatchObject({ canonical: '100000' });
    expect(parseLocaleNumber('3,50', 'it')).toMatchObject({ canonical: '3.50' });
    expect(parseLocaleNumber(' 1,234.5 ', 'en')).toMatchObject({ canonical: '1234.5' });
  });
});

describe('formatEur', () => {
  it('formats amounts in English', () => {
    expect(formatEur(554.6, 'en')).toBe('€554.60');
    expect(formatEur(133_103.24, 'en')).toBe('€133,103.24');
  });

  it('formats amounts in Italian with a non-breaking space before €', () => {
    expect(formatEur(554.6, 'it')).toBe(`554,60${NBSP}€`);
    expect(formatEur(133_103.24, 'it')).toBe(`133.103,24${NBSP}€`);
  });

  it('does not group 4-digit amounts in Italian', () => {
    expect(formatEur(1_000, 'it')).toBe(`1000,00${NBSP}€`);
    expect(formatEur(10_000, 'it')).toBe(`10.000,00${NBSP}€`);
  });
});

describe('formatDecimal', () => {
  it('formats with grouping and the given decimals', () => {
    expect(formatDecimal(100_000, 'en')).toBe('100,000');
    expect(formatDecimal(100_000, 'it')).toBe('100.000');
    expect(formatDecimal(3.5, 'it', 1)).toBe('3,5');
    expect(formatDecimal(3.1234, 'en', 4)).toBe('3.1234');
    expect(formatDecimal(1_000.1, 'en', 2)).toBe('1,000.10');
  });
});
