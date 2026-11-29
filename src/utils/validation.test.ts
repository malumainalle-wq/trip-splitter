import { describe, expect, it } from 'vitest';
import { getSampleTripData } from './storage';
import { type ExpenseFormInput, validateExpenseForm } from './validation';

const members = getSampleTripData().members;

function createBaseInput(overrides: Partial<ExpenseFormInput> = {}): ExpenseFormInput {
  return {
    description: 'Ferry tickets',
    amount: '1000',
    paidBy: 'm1',
    date: '2026-03-15',
    category: 'Travel',
    splitType: 'equal',
    equalMemberIds: ['m1', 'm2'],
    exactShares: {},
    percentShares: {},
    ...overrides,
  };
}

describe('validateExpenseForm', () => {
  it('validates all required fields when empty', () => {
    const result = validateExpenseForm(
      createBaseInput({
        description: '',
        amount: '',
        paidBy: '',
        date: '',
        category: '',
        equalMemberIds: [],
      }),
      members,
      '2026-03-20',
    );

    expect(result.isValid).toBe(false);
    if (!result.isValid) {
      expect(result.errors.description).toBe('Description is required.');
      expect(result.errors.amount).toBe('Amount is required.');
      expect(result.errors.paidBy).toBe('Please select who paid.');
      expect(result.errors.date).toBe('Date is required.');
      expect(result.errors.category).toBe('Category is required.');
      expect(result.errors.split).toBe('Select at least one member.');
    }
  });

  it('rejects description longer than 60 characters and future date', () => {
    const result = validateExpenseForm(
      createBaseInput({
        description: 'A'.repeat(61),
        date: '2026-03-21',
      }),
      members,
      '2026-03-20',
    );

    expect(result.isValid).toBe(false);
    if (!result.isValid) {
      expect(result.errors.description).toBe(
        'Description must be at most 60 characters.',
      );
      expect(result.errors.date).toBe('Date cannot be in the future.');
    }
  });

  it('validates amount rules including negative message, max limit, and decimals', () => {
    const neg = validateExpenseForm(createBaseInput({ amount: '-50' }), members, '2026-03-20');
    expect(neg.isValid).toBe(false);
    if (!neg.isValid) {
      expect(neg.errors.amount).toBe('Amount must be more than ₹0');
    }

    const overMax = validateExpenseForm(
      createBaseInput({ amount: '1000000.01' }),
      members,
      '2026-03-20',
    );
    expect(overMax.isValid).toBe(false);
    if (!overMax.isValid) {
      expect(overMax.errors.amount).toBe('Amount must be at most ₹10,00,000.');
    }

    const threeDec = validateExpenseForm(
      createBaseInput({ amount: '10.125' }),
      members,
      '2026-03-20',
    );
    expect(threeDec.isValid).toBe(false);
    if (!threeDec.isValid) {
      expect(threeDec.errors.amount).toBe('Amount can have at most 2 decimal places.');
    }
  });

  it('shows exact difference when exact split does not match expense amount', () => {
    const under = validateExpenseForm(
      createBaseInput({
        amount: '100',
        splitType: 'exact',
        exactShares: { m1: '50', m2: '37.50' },
      }),
      members,
      '2026-03-20',
    );
    expect(under.isValid).toBe(false);
    if (!under.isValid) {
      expect(under.errors.split).toBe('₹12.50 left to assign');
    }

    const over = validateExpenseForm(
      createBaseInput({
        amount: '100',
        splitType: 'exact',
        exactShares: { m1: '60', m2: '52.50' },
      }),
      members,
      '2026-03-20',
    );
    expect(over.isValid).toBe(false);
    if (!over.isValid) {
      expect(over.errors.split).toBe('₹12.50 over assigned');
    }
  });

  it('validates percentage split rules and returns parsed expense when valid', () => {
    const badPct = validateExpenseForm(
      createBaseInput({
        splitType: 'percent',
        percentShares: { m1: '60', m2: '30' },
      }),
      members,
      '2026-03-20',
    );
    expect(badPct.isValid).toBe(false);

    const validPct = validateExpenseForm(
      createBaseInput({
        amount: '1499.99',
        splitType: 'percent',
        percentShares: { m1: '33.33', m2: '33.33', m3: '33.34' },
      }),
      members,
      '2026-03-20',
    );
    expect(validPct.isValid).toBe(true);
    if (validPct.isValid) {
      expect(validPct.expense.amount).toBe(149999);
      expect(validPct.expense.split).toEqual({
        type: 'percent',
        shares: { m1: 33.33, m2: 33.33, m3: 33.34 },
      });
    }
  });
});
