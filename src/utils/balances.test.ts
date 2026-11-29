import { describe, expect, it } from 'vitest';
import type { Expense, Member } from '../types/expense';
import { calculateMemberBalances } from './balances';
import { getSampleTripData } from './storage';

describe('calculateMemberBalances', () => {
  it('calculates exact balances for sample data and sums to zero', () => {
    const { members, expenses } = getSampleTripData();
    const balances = calculateMemberBalances(members, expenses);

    // Verify all 5 members present
    expect(balances).toHaveLength(5);

    // Total balances across all members must always equal 0
    const netSum = balances.reduce((sum, item) => sum + item.balance, 0);
    expect(netSum).toBe(0);

    // Verify individual expected totals from sample data:
    // e1 (2400000, m1 paid): 480000 each (m1..m5)
    // e2 (325000, m2 paid): 81250 each (m1..m4)
    // e3 (1050000, m3 paid): 350000 each (m3, m4, m5)
    // e4 (200000, m5 paid): m5: 100000, m1: 50000, m2: 50000
    // e5 (100000, m4 paid): m1: 33334, m2: 33333, m3: 33333
    // e6 (149999, m1 paid): m1: 49995, m2: 49995, m3: 50009
    const byId = Object.fromEntries(balances.map((b) => [b.memberId, b.balance]));
    expect(byId.m1).toBe(2549999 - (480000 + 81250 + 50000 + 33334 + 49995));
    expect(byId.m2).toBe(325000 - (480000 + 81250 + 50000 + 33333 + 49995));
    expect(byId.m3).toBe(1050000 - (480000 + 81250 + 350000 + 33333 + 50009));
    expect(byId.m4).toBe(100000 - (480000 + 81250 + 350000));
    expect(byId.m5).toBe(200000 - (480000 + 350000 + 100000));
  });

  it('handles payer not participating in the split', () => {
    const members: Member[] = [
      { id: 'm1', name: 'Aarav' },
      { id: 'm2', name: 'Diya' },
      { id: 'm3', name: 'Kabir' },
      { id: 'm4', name: 'Meera' },
    ];
    const expenses: Expense[] = [
      {
        id: 'e1',
        description: 'Groceries',
        amount: 10000,
        paidBy: 'm4',
        date: '2026-03-14',
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
    ];

    const balances = calculateMemberBalances(members, expenses);
    expect(balances).toEqual([
      { memberId: 'm1', name: 'Aarav', totalPaid: 0, totalShare: 3334, balance: -3334 },
      { memberId: 'm2', name: 'Diya', totalPaid: 0, totalShare: 3333, balance: -3333 },
      { memberId: 'm3', name: 'Kabir', totalPaid: 0, totalShare: 3333, balance: -3333 },
      { memberId: 'm4', name: 'Meera', totalPaid: 10000, totalShare: 0, balance: 10000 },
    ]);
    expect(balances.reduce((sum, item) => sum + item.balance, 0)).toBe(0);
  });

  it('marks settled up when paid equals share', () => {
    const members: Member[] = [
      { id: 'm1', name: 'Aarav' },
      { id: 'm2', name: 'Diya' },
    ];
    const expenses: Expense[] = [
      {
        id: 'e1',
        description: 'Lunch',
        amount: 10000,
        paidBy: 'm1',
        date: '2026-03-14',
        category: 'Food',
        split: { type: 'exact', shares: { m1: 10000 } },
      },
    ];

    const balances = calculateMemberBalances(members, expenses);
    expect(balances[0]?.balance).toBe(0);
    expect(balances[1]?.balance).toBe(0);
  });
});
