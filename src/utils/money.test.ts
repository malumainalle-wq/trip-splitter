import { describe, expect, it } from 'vitest';
import { formatPaise, parsePercentInput, parseRupeesInput } from './money';

describe('formatPaise', () => {
  it('formats zero and small amounts in Indian Rupee format', () => {
    expect(formatPaise(0)).toBe('₹0.00');
    expect(formatPaise(50)).toBe('₹0.50');
    expect(formatPaise(33334)).toBe('₹333.34');
  });

  it('formats thousands and lakhs with Indian digit grouping', () => {
    expect(formatPaise(149999)).toBe('₹1,499.99');
    expect(formatPaise(10000000)).toBe('₹1,00,000.00');
    expect(formatPaise(100000000)).toBe('₹10,00,000.00');
  });

  it('formats negative paise with a leading minus sign', () => {
    expect(formatPaise(-100000)).toBe('-₹1,000.00');
  });
});

describe('parseRupeesInput', () => {
  it('parses valid rupee strings into exact integer paise', () => {
    expect(parseRupeesInput('1250.50')).toEqual({ ok: true, paise: 125050 });
    expect(parseRupeesInput('100')).toEqual({ ok: true, paise: 10000 });
    expect(parseRupeesInput('19.99')).toEqual({ ok: true, paise: 1999 });
    expect(parseRupeesInput('.5')).toEqual({ ok: true, paise: 50 });
    expect(parseRupeesInput('0')).toEqual({ ok: true, paise: 0 });
  });

  it('rejects empty, negative, invalid, and >2 decimal inputs', () => {
    expect(parseRupeesInput('   ')).toEqual({ ok: false, reason: 'required' });
    expect(parseRupeesInput('-10')).toEqual({ ok: false, reason: 'negative' });
    expect(parseRupeesInput('12.345')).toEqual({
      ok: false,
      reason: 'too_many_decimals',
    });
    expect(parseRupeesInput('12abc')).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('parsePercentInput', () => {
  it('parses percentages into integer basis points', () => {
    expect(parsePercentInput('')).toEqual({ ok: true, basisPoints: 0, percent: 0 });
    expect(parsePercentInput('33.34')).toEqual({
      ok: true,
      basisPoints: 3334,
      percent: 33.34,
    });
    expect(parsePercentInput('100')).toEqual({
      ok: true,
      basisPoints: 10000,
      percent: 100,
    });
  });

  it('rejects out-of-range and >2 decimal percentages', () => {
    expect(parsePercentInput('-1')).toEqual({ ok: false, reason: 'out_of_range' });
    expect(parsePercentInput('100.01')).toEqual({
      ok: false,
      reason: 'out_of_range',
    });
    expect(parsePercentInput('33.333')).toEqual({
      ok: false,
      reason: 'too_many_decimals',
    });
  });
});
