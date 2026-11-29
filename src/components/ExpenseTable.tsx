import { Link } from 'react-router-dom';
import {
  CATEGORIES,
  type CategoryFilter,
  type Expense,
  type Member,
} from '../types/expense';
import { formatDisplayDate } from '../utils/date';
import { formatPaise } from '../utils/money';
import { formatSplitSummary } from '../utils/splits';
import styles from './ExpenseTable.module.css';

interface ExpenseTableProps {
  expenses: readonly Expense[];
  members: readonly Member[];
  selectedCategory: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onRequestDelete: (expense: Expense) => void;
}

function isCategoryFilter(value: string): value is CategoryFilter {
  return value === 'All' || CATEGORIES.some((category) => category === value);
}

export function ExpenseTable({
  expenses,
  members,
  selectedCategory,
  onCategoryChange,
  onRequestDelete,
}: ExpenseTableProps) {
  const memberNameById = new Map(members.map((member) => [member.id, member.name]));

  const sortedExpenses = expenses
    .map((expense, index) => ({ expense, index }))
    .filter(
      ({ expense }) =>
        selectedCategory === 'All' || expense.category === selectedCategory,
    )
    .sort((a, b) => {
      const dateCompare = b.expense.date.localeCompare(a.expense.date);
      if (dateCompare !== 0) {
        return dateCompare;
      }
      return b.index - a.index;
    })
    .map(({ expense }) => expense);

  const filteredTotalPaise = sortedExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );

  return (
    <section aria-labelledby="expenses-heading" className={styles.section}>
      <div className={styles.toolbar}>
        <h2 id="expenses-heading" className={styles.heading}>
          Expenses
        </h2>
        <div className={styles.controls}>
          <div className={styles.filterGroup}>
            <label htmlFor="category-filter" className={styles.filterLabel}>
              Category
            </label>
            <select
              id="category-filter"
              className={styles.select}
              value={selectedCategory}
              onChange={(event) => {
                const nextValue = event.target.value;
                if (isCategoryFilter(nextValue)) {
                  onCategoryChange(nextValue);
                }
              }}
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.totalBox}>
            <span className={styles.totalLabel}>Total:</span>{' '}
            <strong className={styles.totalValue}>
              {formatPaise(filteredTotalPaise)}
            </strong>
          </div>
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>No expenses recorded yet.</p>
          <Link to="/expenses/new" className={styles.emptyLink}>
            Add Expense
          </Link>
        </div>
      ) : sortedExpenses.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>
            No expenses found in {selectedCategory}.
          </p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col">Category</th>
                <th scope="col">Paid By</th>
                <th scope="col" className={styles.numericHeader}>
                  Amount
                </th>
                <th scope="col">Split</th>
                <th scope="col" className={styles.actionsHeader}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedExpenses.map((expense) => {
                const payerName = memberNameById.get(expense.paidBy) ?? 'Unknown';
                return (
                  <tr key={expense.id}>
                    <td className={styles.nowrap}>{formatDisplayDate(expense.date)}</td>
                    <td className={styles.descriptionCell}>{expense.description}</td>
                    <td>
                      <span className={styles.categoryBadge}>{expense.category}</span>
                    </td>
                    <td className={styles.nowrap}>{payerName}</td>
                    <td className={`${styles.numericCell} ${styles.nowrap}`}>
                      {formatPaise(expense.amount)}
                    </td>
                    <td className={styles.nowrap}>{formatSplitSummary(expense.split)}</td>
                    <td className={styles.actionsCell}>
                      <button
                        type="button"
                        className={styles.deleteButton}
                        aria-label={`Delete ${expense.description}`}
                        onClick={() => onRequestDelete(expense)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
