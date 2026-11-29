import { describe, expect, it } from 'vitest';
import {
  calculateEqualSplit,
  calculatePercentSplit,
  formatSplitSummary,
} from './splits';

describe('calculateEqualSplit', () => {
  it('splits ₹100 equally between 3 people without losing a paisa', () => {
    const shares = calculateEqualSplit(10000, ['m1', 'm2', 'm3']);
    expect(shares).toEqual({
      m1: 3334,
      m2: 3333,
      m3: 3333,
    });
    const total = Object.values(shares).reduce((sum, val) => sum + val, 0);
    expect(total).toBe(10000);
  });

  it('splits ₹1,000 equally between 3 people with remainder to earliest members', () => {
    const shares = calculateEqualSplit(100000, ['m1', 'm2', 'm3']);
    expect(shares).toEqual({
      m1: 33334,
      m2: 33333,
      m3: 33333,
    });
    expect(Object.values(shares).reduce((sum, val) => sum + val, 0)).toBe(100000);
  });

  it('handles empty member list safely', () => {
    expect(calculateEqualSplit(10000, [])).toEqual({});
  });
});

describe('calculatePercentSplit', () => {
  it('allocates remainder paise deterministically so sum equals exact expense amount', () => {
    const shares = calculatePercentSplit(
      149999,
      { m1: 33.33, m2: 33.33, m3: 33.34 },
      ['m1', 'm2', 'm3', 'm4', 'm5'],
    );

    const total = Object.values(shares).reduce((sum, val) => sum + val, 0);
    expect(total).toBe(149999);
    expect(shares).toEqual({
      m1: 49995,
      m2: 49995,
      m3: 50009,
    });
  });

  it('splits 50/25/25 cleanly', () => {
    const shares = calculatePercentSplit(200000, { m5: 50, m1: 25, m2: 25 });
    expect(shares).toEqual({
      m5: 100000,
      m1: 50000,
      m2: 50000,
    });
  });
});

describe('formatSplitSummary', () => {
  it('formats split descriptions with proper singular/plural labels', () => {
    expect(formatSplitSummary({ type: 'equal', memberIds: ['m1'] })).toBe(
      'Equally, 1 person',
    );
    expect(
      formatSplitSummary({ type: 'equal', memberIds: ['m1', 'm2', 'm3'] }),
    ).toBe('Equally, 3 people');
    expect(
      formatSplitSummary({
        type: 'exact',
        shares: { m3: 350000, m4: 350000, m5: 350000 },
      }),
    ).toBe('Exact, 3 people');
    expect(
      formatSplitSummary({
        type: 'percent',
        shares: { m1: 33.33, m2: 33.33, m3: 33.34 },
      }),
    ).toBe('Percentage, 3 people');
  });
});
