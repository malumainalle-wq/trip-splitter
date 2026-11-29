import {
  CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type ExpenseSplit,
  type Member,
  type SplitType,
} from '../types/expense';
import { getTodayIsoDate, isFutureDate } from './date';
import {
  formatPaise,
  MAX_EXPENSE_PAISE,
  parsePercentInput,
  parseRupeesInput,
} from './money';

export interface ExpenseFormInput {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  category: string;
  splitType: SplitType;
  equalMemberIds: string[];
  exactShares: Record<string, string>;
  percentShares: Record<string, string>;
}

export interface ExpenseFormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  split?: string;
  exactMemberErrors?: Record<string, string>;
  percentMemberErrors?: Record<string, string>;
}

export type ValidateExpenseResult =
  | {
      isValid: true;
      errors: ExpenseFormErrors;
      expense: Omit<Expense, 'id'>;
    }
  | {
      isValid: false;
      errors: ExpenseFormErrors;
    };

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return CATEGORIES.some((category) => category === value);
}

/**
 * Validates the Add Expense form inputs and returns either field-level errors
 * or a sanitized expense payload with amounts in integer paise.
 */
export function validateExpenseForm(
  input: ExpenseFormInput,
  members: readonly Member[],
  todayIso: string = getTodayIsoDate(),
): ValidateExpenseResult {
  const errors: ExpenseFormErrors = {};
  const memberIds = members.map((member) => member.id);
  const memberIdSet = new Set(memberIds);

  // 1. Description
  const trimmedDescription = input.description.trim();
  if (trimmedDescription.length === 0) {
    errors.description = 'Description is required.';
  } else if (trimmedDescription.length > 60) {
    errors.description = 'Description must be at most 60 characters.';
  }

  // 2. Amount
  let amountPaise: number | null = null;
  const amountResult = parseRupeesInput(input.amount);
  if (!amountResult.ok) {
    switch (amountResult.reason) {
      case 'required':
        errors.amount = 'Amount is required.';
        break;
      case 'negative':
        errors.amount = 'Amount must be more than ₹0';
        break;
      case 'too_many_decimals':
        errors.amount = 'Amount can have at most 2 decimal places.';
        break;
      case 'invalid':
        errors.amount = 'Enter a valid amount.';
        break;
    }
  } else if (amountResult.paise <= 0) {
    errors.amount = 'Amount must be more than ₹0';
  } else if (amountResult.paise > MAX_EXPENSE_PAISE) {
    errors.amount = 'Amount must be at most ₹10,00,000.';
  } else {
    amountPaise = amountResult.paise;
  }

  // 3. Paid By
  if (input.paidBy.trim().length === 0 || !memberIdSet.has(input.paidBy)) {
    errors.paidBy = 'Please select who paid.';
  }

  // 4. Date
  if (input.date.trim().length === 0) {
    errors.date = 'Date is required.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Enter a valid date.';
  } else if (isFutureDate(input.date, todayIso)) {
    errors.date = 'Date cannot be in the future.';
  }

  // 5. Category
  const validCategory = isExpenseCategory(input.category) ? input.category : null;
  if (!validCategory) {
    errors.category = 'Category is required.';
  }

  // 6. Split
  let parsedSplit: ExpenseSplit | null = null;

  if (input.splitType === 'equal') {
    const selectedSet = new Set(input.equalMemberIds.filter((id) => memberIdSet.has(id)));
    const orderedSelected = memberIds.filter((id) => selectedSet.has(id));
    if (orderedSelected.length === 0) {
      errors.split = 'Select at least one member.';
    } else {
      parsedSplit = {
        type: 'equal',
        memberIds: orderedSelected,
      };
    }
  } else if (input.splitType === 'exact') {
    const exactMemberErrors: Record<string, string> = {};
    const parsedExactShares: Record<string, number> = {};
    let totalAssignedPaise = 0;

    for (const memberId of memberIds) {
      const rawValue = input.exactShares[memberId] ?? '';
      if (rawValue.trim().length === 0) {
        parsedExactShares[memberId] = 0;
        continue;
      }

      const parsed = parseRupeesInput(rawValue);
      if (!parsed.ok) {
        if (parsed.reason === 'negative') {
          exactMemberErrors[memberId] = 'Amount must be ₹0 or more.';
        } else if (parsed.reason === 'too_many_decimals') {
          exactMemberErrors[memberId] = 'Maximum 2 decimal places.';
        } else {
          exactMemberErrors[memberId] = 'Enter a valid amount.';
        }
      } else {
        parsedExactShares[memberId] = parsed.paise;
        totalAssignedPaise += parsed.paise;
      }
    }

    if (Object.keys(exactMemberErrors).length > 0) {
      errors.exactMemberErrors = exactMemberErrors;
    } else if (amountPaise !== null && totalAssignedPaise !== amountPaise) {
      const diff = Math.abs(amountPaise - totalAssignedPaise);
      errors.split =
        totalAssignedPaise < amountPaise
          ? `${formatPaise(diff)} left to assign`
          : `${formatPaise(diff)} over assigned`;
    } else if (amountPaise !== null) {
      const nonZeroShares: Record<string, number> = {};
      for (const memberId of memberIds) {
        const share = parsedExactShares[memberId] ?? 0;
        if (share > 0) {
          nonZeroShares[memberId] = share;
        }
      }
      parsedSplit = {
        type: 'exact',
        shares: nonZeroShares,
      };
    }
  } else {
    const percentMemberErrors: Record<string, string> = {};
    const parsedPercentShares: Record<string, number> = {};
    let totalBasisPoints = 0;

    for (const memberId of memberIds) {
      const rawValue = input.percentShares[memberId] ?? '';
      const parsed = parsePercentInput(rawValue);
      if (!parsed.ok) {
        if (parsed.reason === 'out_of_range') {
          percentMemberErrors[memberId] = 'Percentage must be between 0 and 100.';
        } else if (parsed.reason === 'too_many_decimals') {
          percentMemberErrors[memberId] = 'Maximum 2 decimal places.';
        } else {
          percentMemberErrors[memberId] = 'Enter a valid percentage.';
        }
      } else {
        parsedPercentShares[memberId] = parsed.percent;
        totalBasisPoints += parsed.basisPoints;
      }
    }

    if (Object.keys(percentMemberErrors).length > 0) {
      errors.percentMemberErrors = percentMemberErrors;
    } else if (totalBasisPoints !== 10_000) {
      const totalPercent = (totalBasisPoints / 100).toFixed(2).replace(/\.00$/, '');
      errors.split = `Percentages must total 100% (currently ${totalPercent}%).`;
    } else {
      const nonZeroShares: Record<string, number> = {};
      for (const memberId of memberIds) {
        const pct = parsedPercentShares[memberId] ?? 0;
        if (pct > 0) {
          nonZeroShares[memberId] = pct;
        }
      }
      parsedSplit = {
        type: 'percent',
        shares: nonZeroShares,
      };
    }
  }

  const hasErrors =
    Boolean(errors.description) ||
    Boolean(errors.amount) ||
    Boolean(errors.paidBy) ||
    Boolean(errors.date) ||
    Boolean(errors.category) ||
    Boolean(errors.split) ||
    Boolean(errors.exactMemberErrors) ||
    Boolean(errors.percentMemberErrors);

  if (hasErrors || amountPaise === null || !validCategory || !parsedSplit) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: {},
    expense: {
      description: trimmedDescription,
      amount: amountPaise,
      paidBy: input.paidBy,
      date: input.date,
      category: validCategory,
      split: parsedSplit,
    },
  };
}

export interface ExactAllocationStatus {
  kind: 'pending' | 'matched' | 'under' | 'over';
  message: string;
}

/**
 * Computes a live status hint for Exact Amounts inputs while the user edits.
 */
export function getExactAllocationStatus(
  amountInput: string,
  exactShares: Record<string, string>,
  memberIds: readonly string[],
): ExactAllocationStatus {
  const parsedTotal = parseRupeesInput(amountInput);
  if (!parsedTotal.ok || parsedTotal.paise <= 0) {
    return {
      kind: 'pending',
      message: 'Enter a valid expense amount to track exact split.',
    };
  }

  let assignedPaise = 0;
  for (const memberId of memberIds) {
    const raw = exactShares[memberId] ?? '';
    if (raw.trim().length === 0) {
      continue;
    }
    const parsedShare = parseRupeesInput(raw);
    if (!parsedShare.ok) {
      return {
        kind: 'pending',
        message: 'Fix invalid member amounts to calculate remaining total.',
      };
    }
    assignedPaise += parsedShare.paise;
  }

  const diff = parsedTotal.paise - assignedPaise;
  if (diff === 0) {
    return { kind: 'matched', message: 'Exact amounts match total (₹0.00 left).' };
  }
  if (diff > 0) {
    return { kind: 'under', message: `${formatPaise(diff)} left to assign` };
  }
  return { kind: 'over', message: `${formatPaise(Math.abs(diff))} over assigned` };
}

export interface PercentAllocationStatus {
  kind: 'pending' | 'matched' | 'under' | 'over';
  message: string;
}

/**
 * Computes a live status hint for Percentage inputs while the user edits.
 */
export function getPercentAllocationStatus(
  percentShares: Record<string, string>,
  memberIds: readonly string[],
): PercentAllocationStatus {
  let totalBasisPoints = 0;
  for (const memberId of memberIds) {
    const raw = percentShares[memberId] ?? '';
    const parsed = parsePercentInput(raw);
    if (!parsed.ok) {
      return {
        kind: 'pending',
        message: 'Fix invalid percentages to calculate total.',
      };
    }
    totalBasisPoints += parsed.basisPoints;
  }

  const diffBp = 10_000 - totalBasisPoints;
  if (diffBp === 0) {
    return { kind: 'matched', message: 'Percentages total 100%.' };
  }
  if (diffBp > 0) {
    return { kind: 'under', message: `${(diffBp / 100).toFixed(2).replace(/\.00$/, '')}% left to assign` };
  }
  return { kind: 'over', message: `${(Math.abs(diffBp) / 100).toFixed(2).replace(/\.00$/, '')}% over assigned` };
}
