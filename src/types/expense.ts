export const CATEGORIES = [
  'Food',
  'Travel',
  'Stay',
  'Activities',
  'Other',
] as const;

export type ExpenseCategory = (typeof CATEGORIES)[number];

export type CategoryFilter = 'All' | ExpenseCategory;

export interface Member {
  id: string;
  name: string;
}

export type SplitType = 'equal' | 'exact' | 'percent';

export type ExpenseSplit =
  | {
      type: 'equal';
      memberIds: string[];
    }
  | {
      type: 'exact';
      shares: Record<string, number>;
    }
  | {
      type: 'percent';
      shares: Record<string, number>;
    };

export interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  date: string;
  category: ExpenseCategory;
  split: ExpenseSplit;
}

export interface TripData {
  members: Member[];
  expenses: Expense[];
}

export interface MemberBalance {
  memberId: string;
  name: string;
  totalPaid: number;
  totalShare: number;
  balance: number;
}
