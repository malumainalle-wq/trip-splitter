import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { createAppStore } from '../store/store';
import { EXPENSES_STORAGE_KEY } from '../utils/storage';

function renderApp(initialPath = '/') {
  const store = createAppStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[initialPath]}>
          <App />
        </MemoryRouter>
      </Provider>,
    ),
  };
}

describe('ExpensesPage and Navigation', () => {
  it('renders member balances, Indian-formatted expenses newest first, and total', () => {
    renderApp('/');

    expect(screen.getByText('Member Balances')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Expenses' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const rows = screen.getAllByRole('row');
    // Header + 6 sample expenses = 7 rows
    expect(rows).toHaveLength(7);
    // Newest expense (2026-03-15 Airport cab) is first data row
    expect(rows[1]).toHaveTextContent('15-03-2026');
    expect(rows[1]).toHaveTextContent('Airport cab');
    expect(rows[1]).toHaveTextContent('₹1,499.99');
    expect(rows[1]).toHaveTextContent('Percentage, 3 people');

    // Total of all 6 sample expenses: 24000 + 3250 + 10500 + 2000 + 1000 + 1499.99 = 42,249.99
    expect(screen.getByText('₹42,249.99')).toBeInTheDocument();
  });

  it('filters expenses by category, updates total, and shows empty category message', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const select = screen.getByLabelText('Category');
    await user.selectOptions(select, 'Food');

    const rows = screen.getAllByRole('row');
    // Header + 2 Food items (Groceries, Beach shack dinner)
    expect(rows).toHaveLength(3);
    expect(screen.getByText('₹4,250.00')).toBeInTheDocument();

    await user.selectOptions(select, 'Other');
    expect(screen.getByText('No expenses found in Other.')).toBeInTheDocument();
    expect(screen.getByText('₹0.00')).toBeInTheDocument();
  });

  it('deletes an expense after confirmation, updates balances, and persists to localStorage', async () => {
    const user = userEvent.setup();
    renderApp('/');

    // Cancel deletion first
    await user.click(screen.getByRole('button', { name: 'Delete Airport cab' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Airport cab/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Airport cab')).toBeInTheDocument();

    // Confirm deletion
    await user.click(screen.getByRole('button', { name: 'Delete Airport cab' }));
    const confirmDialog = screen.getByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Airport cab')).not.toBeInTheDocument();
    expect(screen.getByText('₹40,750.00')).toBeInTheDocument();

    const stored = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(stored).not.toContain('Airport cab');
  });

  it('shows empty state when all expenses are removed', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify([]));
    renderApp('/');

    expect(screen.getByText('No expenses recorded yet.')).toBeInTheDocument();
    const settledLabels = screen.getAllByText('Settled up');
    expect(settledLabels).toHaveLength(5);

    const addExpenseLinks = screen.getAllByRole('link', { name: 'Add Expense' });
    expect(addExpenseLinks).toHaveLength(2);
    await user.click(addExpenseLinks[1]);
    expect(screen.getByRole('heading', { name: 'Add Expense' })).toBeInTheDocument();
  });

  it('renders Page not found for unknown routes with a link back to Expenses', async () => {
    const user = userEvent.setup();
    renderApp('/unknown/route');

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to Expenses' }));
    expect(screen.getByRole('heading', { name: 'Goa Trip Overview' })).toBeInTheDocument();
  });
});
