import { validateExpense } from './expenses';
import type { Expense, Member, MemberId, Transfer } from './models';

export function calculateTransfers(members: Member[], expenses: Expense[]): Transfer[] {
  const netByMember = new Map(members.map((member) => [member.id, 0]));

  for (const expense of expenses) {
    validateExpense(expense, members);
    netByMember.set(expense.payerId, netByMember.get(expense.payerId)! + expense.totalPaise);
    for (const [memberId, sharePaise] of Object.entries(expense.shares)) {
      netByMember.set(memberId, netByMember.get(memberId)! - sharePaise);
    }
  }

  const debtors: { id: MemberId; amount: number }[] = [];
  const creditors: { id: MemberId; amount: number }[] = [];
  for (const member of members) {
    const net = netByMember.get(member.id)!;
    if (net < 0) debtors.push({ id: member.id, amount: -net });
    if (net > 0) creditors.push({ id: member.id, amount: net });
  }

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountPaise = Math.min(debtor.amount, creditor.amount);
    transfers.push({
      fromMemberId: debtor.id,
      toMemberId: creditor.id,
      amountPaise,
    });
    debtor.amount -= amountPaise;
    creditor.amount -= amountPaise;
    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }
  return transfers;
}