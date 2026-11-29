import sampleDataJson from '../data/sample-data.json';
import type { Expense, ExpenseSplit, Member, TripData } from '../types/expense';
import { isExpenseCategory } from './validation';

export const EXPENSES_STORAGE_KEY = 'trip-splitter:expenses:v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidMember(value: unknown): value is Member {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0
  );
}

function isValidNumberRecord(
  value: unknown,
  validMemberIds: ReadonlySet<string>,
): value is Record<string, number> {
  if (!isRecord(value)) {
    return false;
  }
  return Object.entries(value).every(
    ([memberId, amount]) =>
      validMemberIds.has(memberId) &&
      typeof amount === 'number' &&
      Number.isFinite(amount) &&
      amount >= 0,
  );
}

function isValidSplit(
  value: unknown,
  validMemberIds: ReadonlySet<string>,
): value is ExpenseSplit {
  if (!isRecord(value) || typeof value.type !== 'string') {
    return false;
  }

  if (value.type === 'equal') {
    return (
      Array.isArray(value.memberIds) &&
      value.memberIds.length > 0 &&
      value.memberIds.every(
        (id) => typeof id === 'string' && validMemberIds.has(id),
      )
    );
  }

  if (value.type === 'exact' || value.type === 'percent') {
    return isValidNumberRecord(value.shares, validMemberIds);
  }

  return false;
}

function isValidExpense(
  value: unknown,
  validMemberIds: ReadonlySet<string>,
): value is Expense {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.description === 'string' &&
    value.description.length > 0 &&
    typeof value.amount === 'number' &&
    Number.isInteger(value.amount) &&
    value.amount > 0 &&
    typeof value.paidBy === 'string' &&
    validMemberIds.has(value.paidBy) &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    typeof value.category === 'string' &&
    isExpenseCategory(value.category) &&
    isValidSplit(value.split, validMemberIds)
  );
}

export function getSampleTripData(): TripData {
  const members: Member[] = Array.isArray(sampleDataJson.members)
    ? sampleDataJson.members.filter(isValidMember)
    : [];
  const validMemberIds = new Set(members.map((member) => member.id));
  const expenses: Expense[] = Array.isArray(sampleDataJson.expenses)
    ? sampleDataJson.expenses.filter((item) => isValidExpense(item, validMemberIds))
    : [];

  return { members, expenses };
}

/**
 * Loads members from bundled sample data and expenses from localStorage.
 * Falls back to sample expenses if storage is empty, unreadable, or malformed.
 */
export function loadInitialTripData(): TripData {
  const sampleData = getSampleTripData();
  const validMemberIds = new Set(sampleData.members.map((member) => member.id));

  try {
    const raw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (raw === null) {
      return sampleData;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return sampleData;
    }

    const validatedExpenses: Expense[] = [];
    for (const item of parsed) {
      if (!isValidExpense(item, validMemberIds)) {
        return sampleData;
      }
      validatedExpenses.push(item);
    }

    return {
      members: sampleData.members,
      expenses: validatedExpenses,
    };
  } catch {
    return sampleData;
  }
}

/**
 * Persists the current expenses array to localStorage.
 */
export function saveExpensesToStorage(expenses: readonly Expense[]): void {
  try {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Ignore storage quota or private browsing write errors gracefully.
  }
}
