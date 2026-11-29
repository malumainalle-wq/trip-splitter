import { describe, expect, it } from 'vitest';
import {
  EXPENSES_STORAGE_KEY,
  getSampleTripData,
  loadInitialTripData,
  saveExpensesToStorage,
} from './storage';

describe('localStorage persistence', () => {
  it('initializes from sample data when localStorage is empty', () => {
    const data = loadInitialTripData();
    const sample = getSampleTripData();
    expect(data.members).toEqual(sample.members);
    expect(data.expenses).toEqual(sample.expenses);
  });

  it('falls back to sample data when localStorage contains malformed JSON or invalid shape', () => {
    const sample = getSampleTripData();

    window.localStorage.setItem(EXPENSES_STORAGE_KEY, '{not valid json');
    expect(loadInitialTripData().expenses).toEqual(sample.expenses);

    window.localStorage.setItem(
      EXPENSES_STORAGE_KEY,
      JSON.stringify([{ id: 'bad', description: 'Invalid' }]),
    );
    expect(loadInitialTripData().expenses).toEqual(sample.expenses);
  });

  it('persists and restores modified expenses list', () => {
    const sample = getSampleTripData();
    const updated = sample.expenses.slice(0, 2);
    saveExpensesToStorage(updated);

    const loaded = loadInitialTripData();
    expect(loaded.expenses).toEqual(updated);
  });
});
