import type { Expense, Member, MemberId } from './models';
import { formatPaise } from './money';

export interface ExpenseInput {
  id: string;
  description: string;
  totalPaise: number;
  payerId: MemberId;
  participantIds: MemberId[];
  splitMode: 'equal' | 'exact';
  shares?: Record<MemberId, number>;
  createdAt: string;
}

function validateParticipants(
  payerId: MemberId,
  participantIds: MemberId[],
  members: Member[],
): void {
  const memberIds = new Set(members.map((member) => member.id));
  if (!memberIds.has(payerId)) {
    throw new Error('Choose a payer who belongs to this group.');
  }
  if (participantIds.length === 0 || new Set(participantIds).size !== participantIds.length) {
    throw new Error('Choose at least one unique participant.');
  }
  if (participantIds.some((id) => !memberIds.has(id))) {
    throw new Error('Every participant must belong to this group.');
  }
}

export function createExpense(input: ExpenseInput, members: Member[]): Expense {
  if (!Number.isSafeInteger(input.totalPaise) || input.totalPaise <= 0) {
    throw new Error('Expense total must be a positive amount in paise.');
  }
  if (!input.description.trim()) {
    throw new Error('Enter a description for the expense.');
  }
  validateParticipants(input.payerId, input.participantIds, members);

  let shares: Record<MemberId, number>;
  if (input.splitMode === 'equal') {
    const baseShare = Math.floor(input.totalPaise / input.participantIds.length);
    const remainder = input.totalPaise % input.participantIds.length;
    shares = Object.fromEntries(
      input.participantIds.map((id, index) => [id, baseShare + (index < remainder ? 1 : 0)]),
    );
  } else {
    if (!input.shares) {
      throw new Error('Enter an amount for each participant.');
    }
    const exactShares = input.shares;
    const shareIds = Object.keys(exactShares);
    if (
      shareIds.length !== input.participantIds.length ||
      input.participantIds.some((id) => !Object.hasOwn(exactShares, id))
    ) {
      throw new Error('Enter an amount for each selected participant.');
    }
    if (Object.values(exactShares).some((amount) => !Number.isSafeInteger(amount) || amount < 0)) {
      throw new Error('Each share must be a non-negative amount in paise.');
    }
    const sharesTotal = Object.values(exactShares).reduce((sum, amount) => sum + amount, 0);
    if (!Number.isSafeInteger(sharesTotal) || sharesTotal !== input.totalPaise) {
      throw new Error(`Exact shares must add up to the expense total of ${formatPaise(input.totalPaise)}.`);
    }
    shares = { ...exactShares };
  }

  return {
    id: input.id,
    description: input.description.trim(),
    totalPaise: input.totalPaise,
    payerId: input.payerId,
    participantIds: [...input.participantIds],
    splitMode: input.splitMode,
    shares,
    createdAt: input.createdAt,
  };
}

export function validateExpense(expense: Expense, members: Member[]): void {
  const shareIds = Object.keys(expense.shares);
  if (
    shareIds.length !== expense.participantIds.length ||
    expense.participantIds.some((id) => !Object.hasOwn(expense.shares, id))
  ) {
    throw new Error('Recorded shares must match the selected participants.');
  }
  createExpense({ ...expense, shares: expense.shares }, members);
  if (expense.splitMode === 'equal') {
    const expected = createExpense({ ...expense, shares: undefined }, members).shares;
    if (expense.participantIds.some((id) => expense.shares[id] !== expected[id])) {
      throw new Error('Equal shares do not match the recorded total.');
    }
  }
}