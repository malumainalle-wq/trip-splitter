import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { createAppStore } from '../store/store';
import { EXPENSES_STORAGE_KEY } from '../utils/storage';

function renderAtRoute(initialPath: string) {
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

describe('AddExpensePage', () => {
  it('displays validation errors for invalid inputs and does not save', async () => {
    const user = userEvent.setup();
    const { store } = renderAtRoute('/expenses/new');

    const initialCount = store.getState().expenses.items.length;

    // Submit empty form
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Description is required.')).toBeInTheDocument();
    expect(screen.getByText('Amount is required.')).toBeInTheDocument();
    expect(screen.getByText('Please select who paid.')).toBeInTheDocument();
    expect(screen.getByText('Date is required.')).toBeInTheDocument();
    expect(screen.getByText('Category is required.')).toBeInTheDocument();
    expect(store.getState().expenses.items).toHaveLength(initialCount);

    // Enter negative amount, >60 char description, future date, and uncheck all members
    await user.type(screen.getByLabelText(/Description/i), 'X'.repeat(61));
    await user.type(screen.getByLabelText(/Amount \(₹\)/i), '-25');
    await user.type(screen.getByLabelText(/^Date$/i), '2099-01-01');

    const checkboxes = screen.getAllByRole('checkbox');
    for (const checkbox of checkboxes) {
      await user.click(checkbox);
    }

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      screen.getByText('Description must be at most 60 characters.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Amount must be more than ₹0')).toBeInTheDocument();
    expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(screen.getByText('Select at least one member.')).toBeInTheDocument();
    expect(store.getState().expenses.items).toHaveLength(initialCount);
  });

  it('shows exact split difference error when member amounts do not sum to expense', async () => {
    const user = userEvent.setup();
    renderAtRoute('/expenses/new');

    await user.type(screen.getByLabelText(/Description/i), 'Kayaking');
    await user.type(screen.getByLabelText(/Amount \(₹\)/i), '100');
    await user.selectOptions(screen.getByLabelText(/Paid By/i), 'm1');
    await user.type(screen.getByLabelText(/^Date$/i), '2026-03-16');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'Activities');

    await user.click(screen.getByRole('radio', { name: 'Exact Amounts' }));
    await user.type(screen.getByLabelText('Aarav (₹)'), '50');
    await user.type(screen.getByLabelText('Diya (₹)'), '37.50');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getAllByText('₹12.50 left to assign').length).toBeGreaterThan(0);
  });

  it('saves a valid expense, redirects to Expenses, shows success message, and persists to localStorage', async () => {
    const user = userEvent.setup();
    renderAtRoute('/expenses/new');

    await user.type(screen.getByLabelText(/Description/i), 'Sunset cruise');
    await user.type(screen.getByLabelText(/Amount \(₹\)/i), '1000');
    await user.selectOptions(screen.getByLabelText(/Paid By/i), 'm4');
    await user.type(screen.getByLabelText(/^Date$/i), '2026-03-16');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'Activities');

    // Uncheck Meera and Rohan so split is Aarav, Diya, Kabir (3 people)
    await user.click(screen.getByRole('checkbox', { name: /Meera/i }));
    await user.click(screen.getByRole('checkbox', { name: /Rohan/i }));

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Expense added successfully.',
    );

    const table = screen.getByRole('table');
    const sunsetRow = within(table).getByText('Sunset cruise').closest('tr');
    expect(sunsetRow).not.toBeNull();
    if (sunsetRow) {
      expect(within(sunsetRow).getByText('₹1,000.00')).toBeInTheDocument();
      expect(within(sunsetRow).getByText('Equally, 3 people')).toBeInTheDocument();
    }

    const persistedRaw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    expect(persistedRaw).not.toBeNull();
    expect(persistedRaw).toContain('Sunset cruise');
  });

  it('saves a valid percentage split expense', async () => {
    const user = userEvent.setup();
    renderAtRoute('/expenses/new');

    await user.type(screen.getByLabelText(/Description/i), 'Surf lesson');
    await user.type(screen.getByLabelText(/Amount \(₹\)/i), '1500');
    await user.selectOptions(screen.getByLabelText(/Paid By/i), 'm2');
    await user.type(screen.getByLabelText(/^Date$/i), '2026-03-16');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'Activities');

    await user.click(screen.getByRole('radio', { name: 'Percentages' }));
    await user.type(screen.getByLabelText('Aarav (%)'), '60');
    await user.type(screen.getByLabelText('Diya (%)'), '40');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Expense added successfully.',
    );
    const table = screen.getByRole('table');
    expect(within(table).getByText('Surf lesson')).toBeInTheDocument();
    expect(within(table).getByText('Percentage, 2 people')).toBeInTheDocument();
  });

  it('navigates back to Expenses on Cancel without saving', async () => {
    const user = userEvent.setup();
    const { store } = renderAtRoute('/expenses/new');
    const initialCount = store.getState().expenses.items.length;

    await user.type(screen.getByLabelText(/Description/i), 'Draft item');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('heading', { name: 'Goa Trip Overview' })).toBeInTheDocument();
    expect(store.getState().expenses.items).toHaveLength(initialCount);
  });
});
