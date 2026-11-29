import type { Expense, ExpenseSplit } from '../types/expense';

/**
 * Divides totalPaise equally among memberIds.
 * Deterministic remainder rule: extra paise (totalPaise % memberIds.length)
 * are assigned 1 paisa each to the earliest members in memberIds order.
 */
export function calculateEqualSplit(
  totalPaise: number,
  memberIds: readonly string[],
): Record<string, number> {
  const count = memberIds.length;
  if (count === 0) {
    return {};
  }

  const baseShare = Math.floor(totalPaise / count);
  const remainder = totalPaise % count;
  const result: Record<string, number> = {};

  memberIds.forEach((memberId, index) => {
    result[memberId] = index < remainder ? baseShare + 1 : baseShare;
  });

  return result;
}

/**
 * Allocates totalPaise according to percentage shares using the Largest Remainder
 * (Hamilton) method in integer basis points, breaking remainder ties deterministically
 * by memberOrder (or input key order if omitted).
 */
export function calculatePercentSplit(
  totalPaise: number,
  shares: Record<string, number>,
  memberOrder?: readonly string[],
): Record<string, number> {
  const orderedIds = orderMemberIds(Object.keys(shares), memberOrder);
  if (orderedIds.length === 0) {
    return {};
  }

  const allocations = orderedIds.map((memberId, index) => {
    const pct = shares[memberId] ?? 0;
    const basisPoints = Math.round(pct * 100);
    const numerator = totalPaise * basisPoints;
    const floorPaise = Math.floor(numerator / 10_000);
    const remainder = numerator % 10_000;
    return {
      memberId,
      index,
      paise: floorPaise,
      remainder,
    };
  });

  const allocatedSum = allocations.reduce((sum, item) => sum + item.paise, 0);
  const leftoverPaise = totalPaise - allocatedSum;

  if (leftoverPaise > 0) {
    const ranked = [...allocations].sort((a, b) => {
      if (b.remainder !== a.remainder) {
        return b.remainder - a.remainder;
      }
      return a.index - b.index;
    });

    for (let i = 0; i < leftoverPaise && i < ranked.length; i += 1) {
      const target = ranked[i];
      if (target) {
        target.paise += 1;
      }
    }
  }

  const result: Record<string, number> = {};
  for (const item of allocations) {
    result[item.memberId] = item.paise;
  }
  return result;
}

function orderMemberIds(
  ids: readonly string[],
  memberOrder?: readonly string[],
): string[] {
  if (!memberOrder || memberOrder.length === 0) {
    return [...ids];
  }
  const rankMap = new Map<string, number>();
  memberOrder.forEach((id, index) => rankMap.set(id, index));

  return [...ids].sort((a, b) => {
    const rankA = rankMap.get(a);
    const rankB = rankMap.get(b);
    if (rankA !== undefined && rankB !== undefined) {
      return rankA - rankB;
    }
    if (rankA !== undefined) {
      return -1;
    }
    if (rankB !== undefined) {
      return 1;
    }
    return 0;
  });
}

/**
 * Returns the paise owed by each participating member for an expense.
 */
export function getExpenseShares(
  expense: Expense,
  memberOrder?: readonly string[],
): Record<string, number> {
  switch (expense.split.type) {
    case 'equal':
      return calculateEqualSplit(expense.amount, expense.split.memberIds);
    case 'exact':
      return { ...expense.split.shares };
    case 'percent':
      return calculatePercentSplit(expense.amount, expense.split.shares, memberOrder);
  }
}

/**
 * Formats the split column text, e.g. "Equally, 4 people" or "Percentage, 3 people".
 */
export function formatSplitSummary(split: ExpenseSplit): string {
  let label: string;
  let participantCount: number;

  switch (split.type) {
    case 'equal':
      label = 'Equally';
      participantCount = split.memberIds.length;
      break;
    case 'exact':
      label = 'Exact';
      participantCount = Object.values(split.shares).filter((amount) => amount > 0).length;
      break;
    case 'percent':
      label = 'Percentage';
      participantCount = Object.values(split.shares).filter((pct) => pct > 0).length;
      break;
  }

  const unit = participantCount === 1 ? 'person' : 'people';
  return `${label}, ${participantCount} ${unit}`;
}
