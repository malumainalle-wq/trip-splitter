import { combineReducers, configureStore, type Middleware } from '@reduxjs/toolkit';
import { loadInitialTripData, saveExpensesToStorage } from '../utils/storage';
import expensesReducer, { addExpense, deleteExpense } from './expensesSlice';
import membersReducer from './membersSlice';

const rootReducer = combineReducers({
  members: membersReducer,
  expenses: expensesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

const localStoragePersistenceMiddleware: Middleware<object, RootState> =
  (storeApi) => (next) => (action) => {
    const result = next(action);
    if (addExpense.match(action) || deleteExpense.match(action)) {
      saveExpensesToStorage(storeApi.getState().expenses.items);
    }
    return result;
  };

export function createAppStore(preloadedState?: Partial<RootState>) {
  const initialData = loadInitialTripData();

  return configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState ?? {
      members: { items: initialData.members },
      expenses: { items: initialData.expenses },
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(localStoragePersistenceMiddleware),
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
