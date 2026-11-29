import type { Expense, Member, MemberBalance } from '../types/expense';
import { getExpenseShares } from './splits';

/**
 * Calculates each member's balance = totalPaid - totalShare in integer paise.
 * Positive balance means the member gets money back; negative means they owe money.
 * Sum of all member balances is always 0 when expenses reference valid members.
 */
export function calculateMemberBalances(
  members: readonly Member[],
  expenses: readonly Expense[],
): MemberBalance[] {
  const paidByMember = new Map<string, number>();
  const shareByMember = new Map<string, number>();
  const memberOrder = members.map((member) => member.id);

  for (const member of members) {
    paidByMember.set(member.id, 0);
    shareByMember.set(member.id, 0);
  }

  for (const expense of expenses) {
    const currentPaid = paidByMember.get(expense.paidBy);
    if (currentPaid !== undefined) {
      paidByMember.set(expense.paidBy, currentPaid + expense.amount);
    }

    const shares = getExpenseShares(expense, memberOrder);
    for (const [memberId, sharePaise] of Object.entries(shares)) {
      const currentShare = shareByMember.get(memberId);
      if (currentShare !== undefined) {
        shareByMember.set(memberId, currentShare + sharePaise);
      }
    }
  }

  return members.map((member) => {
    const totalPaid = paidByMember.get(member.id) ?? 0;
    const totalShare = shareByMember.get(member.id) ?? 0;
    return {
      memberId: member.id,
      name: member.name,
      totalPaid,
      totalShare,
      balance: totalPaid - totalShare,
    };
  });
}
