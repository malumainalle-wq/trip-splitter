import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExpenseTable } from '../components/ExpenseTable';
import { MemberBalances } from '../components/MemberBalances';
import { deleteExpense } from '../store/expensesSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import type { CategoryFilter, Expense } from '../types/expense';
import { calculateMemberBalances } from '../utils/balances';
import { formatPaise } from '../utils/money';
import styles from './ExpensesPage.module.css';

function extractSuccessMessage(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  for (const [key, value] of Object.entries(state)) {
    if (key === 'successMessage' && typeof value === 'string') {
      return value;
    }
  }
  return null;
}

export function ExpensesPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const members = useAppSelector((state) => state.members.items);
  const expenses = useAppSelector((state) => state.expenses.items);

  const initialBanner = extractSuccessMessage(location.state);
  const [bannerMessage, setBannerMessage] = useState<string | null>(initialBanner);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const balances = calculateMemberBalances(members, expenses);

  const handleConfirmDelete = () => {
    if (!expenseToDelete) {
      return;
    }
    dispatch(deleteExpense(expenseToDelete.id));
    setExpenseToDelete(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>Goa Trip Overview</h1>
        <p className={styles.subtitle}>
          Track shared expenses and see who gets money back or owes.
        </p>
      </div>

      {bannerMessage ? (
        <div role="status" className={styles.successBanner}>
          <span>{bannerMessage}</span>
          <button
            type="button"
            className={styles.dismissButton}
            aria-label="Dismiss notification"
            onClick={() => setBannerMessage(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <MemberBalances balances={balances} />

      <ExpenseTable
        expenses={expenses}
        members={members}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        onRequestDelete={setExpenseToDelete}
      />

      <ConfirmDialog
        isOpen={expenseToDelete !== null}
        title="Delete expense?"
        message={
          expenseToDelete
            ? `Are you sure you want to delete "${expenseToDelete.description}" (${formatPaise(expenseToDelete.amount)})? This action cannot be undone.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setExpenseToDelete(null)}
      />
    </div>
  );
}
