import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addExpense } from '../store/expensesSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { CATEGORIES, type SplitType } from '../types/expense';
import { formatPaise, MAX_EXPENSE_PAISE, parseRupeesInput } from '../utils/money';
import { calculateEqualSplit } from '../utils/splits';
import {
  type ExpenseFormErrors,
  getExactAllocationStatus,
  getPercentAllocationStatus,
  validateExpenseForm,
} from '../utils/validation';
import styles from './AddExpensePage.module.css';

function generateExpenseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `exp_${crypto.randomUUID()}`;
  }
  return `exp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const SPLIT_OPTIONS: ReadonlyArray<{ value: SplitType; label: string }> = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Exact Amounts' },
  { value: 'percent', label: 'Percentages' },
];

export function AddExpensePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const members = useAppSelector((state) => state.members.items);
  const memberIds = members.map((member) => member.id);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [equalMemberIds, setEqualMemberIds] = useState<string[]>(() => memberIds);
  const [exactShares, setExactShares] = useState<Record<string, string>>({});
  const [percentShares, setPercentShares] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<ExpenseFormErrors>({});

  const parsedAmount = parseRupeesInput(amount);
  const validAmountPaise =
    parsedAmount.ok &&
    parsedAmount.paise > 0 &&
    parsedAmount.paise <= MAX_EXPENSE_PAISE
      ? parsedAmount.paise
      : null;

  const equalSharePreview =
    splitType === 'equal' && validAmountPaise !== null && equalMemberIds.length > 0
      ? calculateEqualSplit(
          validAmountPaise,
          memberIds.filter((id) => equalMemberIds.includes(id)),
        )
      : null;

  const exactStatus = getExactAllocationStatus(amount, exactShares, memberIds);
  const percentStatus = getPercentAllocationStatus(percentShares, memberIds);

  const toggleEqualMember = (memberId: string) => {
    setEqualMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const handleExactShareChange = (memberId: string, value: string) => {
    setExactShares((prev) => ({
      ...prev,
      [memberId]: value,
    }));
  };

  const handlePercentShareChange = (memberId: string, value: string) => {
    setPercentShares((prev) => ({
      ...prev,
      [memberId]: value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validation = validateExpenseForm(
      {
        description,
        amount,
        paidBy,
        date,
        category,
        splitType,
        equalMemberIds,
        exactShares,
        percentShares,
      },
      members,
    );

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    dispatch(
      addExpense({
        id: generateExpenseId(),
        ...validation.expense,
      }),
    );

    navigate('/', {
      state: { successMessage: 'Expense added successfully.' },
    });
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>Add Expense</h1>
        <p className={styles.subtitle}>
          Record who paid and choose how to split the cost.
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldGroup}>
          <div className={styles.labelRow}>
            <label htmlFor="expense-description" className={styles.label}>
              Description
            </label>
            <span className={styles.charCount}>{description.trim().length}/60</span>
          </div>
          <input
            id="expense-description"
            name="description"
            type="text"
            className={errors.description ? `${styles.input} ${styles.inputError}` : styles.input}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="e.g. Beach shack dinner"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'description-error' : undefined}
          />
          {errors.description ? (
            <p id="description-error" className={styles.errorText} role="alert">
              {errors.description}
            </p>
          ) : null}
        </div>

        <div className={styles.twoColumn}>
          <div className={styles.fieldGroup}>
            <label htmlFor="expense-amount" className={styles.label}>
              Amount (₹)
            </label>
            <input
              id="expense-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              className={errors.amount ? `${styles.input} ${styles.inputError}` : styles.input}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'amount-error' : undefined}
            />
            {errors.amount ? (
              <p id="amount-error" className={styles.errorText} role="alert">
                {errors.amount}
              </p>
            ) : null}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="expense-date" className={styles.label}>
              Date
            </label>
            <input
              id="expense-date"
              name="date"
              type="date"
              className={errors.date ? `${styles.input} ${styles.inputError}` : styles.input}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'date-error' : undefined}
            />
            {errors.date ? (
              <p id="date-error" className={styles.errorText} role="alert">
                {errors.date}
              </p>
            ) : null}
          </div>
        </div>

        <div className={styles.twoColumn}>
          <div className={styles.fieldGroup}>
            <label htmlFor="expense-paid-by" className={styles.label}>
              Paid By
            </label>
            <select
              id="expense-paid-by"
              name="paidBy"
              className={errors.paidBy ? `${styles.input} ${styles.inputError}` : styles.input}
              value={paidBy}
              onChange={(event) => setPaidBy(event.target.value)}
              aria-invalid={Boolean(errors.paidBy)}
              aria-describedby={errors.paidBy ? 'paid-by-error' : undefined}
            >
              <option value="">Select member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            {errors.paidBy ? (
              <p id="paid-by-error" className={styles.errorText} role="alert">
                {errors.paidBy}
              </p>
            ) : null}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="expense-category" className={styles.label}>
              Category
            </label>
            <select
              id="expense-category"
              name="category"
              className={errors.category ? `${styles.input} ${styles.inputError}` : styles.input}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'category-error' : undefined}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p id="category-error" className={styles.errorText} role="alert">
                {errors.category}
              </p>
            ) : null}
          </div>
        </div>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Split Type</legend>
          <div className={styles.radioRow}>
            {SPLIT_OPTIONS.map((option) => (
              <label key={option.value} className={styles.radioLabel}>
                <input
                  type="radio"
                  name="splitType"
                  value={option.value}
                  checked={splitType === option.value}
                  onChange={() => {
                    setSplitType(option.value);
                    setErrors((prev) => ({
                      ...prev,
                      split: undefined,
                      exactMemberErrors: undefined,
                      percentMemberErrors: undefined,
                    }));
                  }}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>

          {splitType === 'equal' ? (
            <div className={styles.splitPanel}>
              <p className={styles.splitHint}>
                Select the members sharing this expense:
              </p>
              <div className={styles.checkboxList}>
                {members.map((member) => {
                  const isChecked = equalMemberIds.includes(member.id);
                  const previewPaise = equalSharePreview?.[member.id];
                  return (
                    <label key={member.id} className={styles.memberRow}>
                      <span className={styles.checkboxControl}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleEqualMember(member.id)}
                        />
                        <span>{member.name}</span>
                      </span>
                      {previewPaise !== undefined ? (
                        <span className={styles.previewAmount}>
                          {formatPaise(previewPaise)}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
              {errors.split ? (
                <p className={styles.errorText} role="alert">
                  {errors.split}
                </p>
              ) : null}
            </div>
          ) : null}

          {splitType === 'exact' ? (
            <div className={styles.splitPanel}>
              <p
                className={`${styles.allocationStatus} ${
                  exactStatus.kind === 'matched'
                    ? styles.statusMatched
                    : exactStatus.kind === 'under' || exactStatus.kind === 'over'
                      ? styles.statusMismatch
                      : ''
                }`}
              >
                {exactStatus.message}
              </p>
              <div className={styles.memberInputs}>
                {members.map((member) => {
                  const memberError = errors.exactMemberErrors?.[member.id];
                  const inputId = `exact-share-${member.id}`;
                  const errorId = `exact-error-${member.id}`;
                  return (
                    <div key={member.id} className={styles.memberInputRow}>
                      <label htmlFor={inputId} className={styles.memberLabel}>
                        {member.name} (₹)
                      </label>
                      <div className={styles.memberFieldWrapper}>
                        <input
                          id={inputId}
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          className={
                            memberError ? `${styles.input} ${styles.inputError}` : styles.input
                          }
                          value={exactShares[member.id] ?? ''}
                          onChange={(event) =>
                            handleExactShareChange(member.id, event.target.value)
                          }
                          aria-invalid={Boolean(memberError)}
                          aria-describedby={memberError ? errorId : undefined}
                        />
                        {memberError ? (
                          <p id={errorId} className={styles.errorText} role="alert">
                            {memberError}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              {errors.split ? (
                <p className={styles.errorText} role="alert">
                  {errors.split}
                </p>
              ) : null}
            </div>
          ) : null}

          {splitType === 'percent' ? (
            <div className={styles.splitPanel}>
              <p
                className={`${styles.allocationStatus} ${
                  percentStatus.kind === 'matched'
                    ? styles.statusMatched
                    : percentStatus.kind === 'under' || percentStatus.kind === 'over'
                      ? styles.statusMismatch
                      : ''
                }`}
              >
                {percentStatus.message}
              </p>
              <div className={styles.memberInputs}>
                {members.map((member) => {
                  const memberError = errors.percentMemberErrors?.[member.id];
                  const inputId = `percent-share-${member.id}`;
                  const errorId = `percent-error-${member.id}`;
                  return (
                    <div key={member.id} className={styles.memberInputRow}>
                      <label htmlFor={inputId} className={styles.memberLabel}>
                        {member.name} (%)
                      </label>
                      <div className={styles.memberFieldWrapper}>
                        <input
                          id={inputId}
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          className={
                            memberError ? `${styles.input} ${styles.inputError}` : styles.input
                          }
                          value={percentShares[member.id] ?? ''}
                          onChange={(event) =>
                            handlePercentShareChange(member.id, event.target.value)
                          }
                          aria-invalid={Boolean(memberError)}
                          aria-describedby={memberError ? errorId : undefined}
                        />
                        {memberError ? (
                          <p id={errorId} className={styles.errorText} role="alert">
                            {memberError}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              {errors.split ? (
                <p className={styles.errorText} role="alert">
                  {errors.split}
                </p>
              ) : null}
            </div>
          ) : null}
        </fieldset>

        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => navigate('/')}
          >
            Cancel
          </button>
          <button type="submit" className={styles.saveButton}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
