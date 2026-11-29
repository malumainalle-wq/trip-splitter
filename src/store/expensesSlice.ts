import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Expense } from '../types/expense';
import { getSampleTripData } from '../utils/storage';

export interface ExpensesState {
  items: Expense[];
}

const initialState: ExpensesState = {
  items: getSampleTripData().expenses,
};

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    addExpense(state, action: PayloadAction<Expense>) {
      state.items.push(action.payload);
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.items = state.items.filter((expense) => expense.id !== action.payload);
    },
  },
});

export const { addExpense, deleteExpense } = expensesSlice.actions;
export default expensesSlice.reducer;
