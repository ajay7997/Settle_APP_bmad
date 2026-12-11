import { describe, expect, it } from 'vitest';
import { formatPaise, parseRupeesToPaise } from './money';

describe('INR money', () => {
  it('parses rupees into integer paise without floating point arithmetic', () => {
    expect(parseRupeesToPaise('1234.5')).toBe(123450);
    expect(parseRupeesToPaise('0.01')).toBe(1);
  });

  it.each(['0', '-1', '1.001', '1,000', 'abc'])('rejects invalid amount %s', (value) => {
    expect(() => parseRupeesToPaise(value)).toThrow();
  });

  it('formats paise as INR', () => {
    expect(formatPaise(123450)).toBe('₹1,234.50');
  });
});