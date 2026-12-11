import { describe, expect, it } from 'vitest';
import { createExpense } from './expenses';
import type { Member } from './models';

const members: Member[] = [
  { id: 'a', name: 'Asha' },
  { id: 'b', name: 'Ben' },
  { id: 'c', name: 'Chen' },
];

describe('createExpense', () => {
  const common = {
    id: 'e1',
    description: 'Dinner',
    totalPaise: 100,
    payerId: 'a',
    participantIds: ['a', 'b', 'c'],
    createdAt: '2026-12-11T00:00:00.000Z',
  };

  it('allocates remainder paise in stable participant order', () => {
    const expense = createExpense({ ...common, splitMode: 'equal' }, members);
    expect(expense.shares).toEqual({ a: 34, b: 33, c: 33 });
    expect(Object.values(expense.shares).reduce((sum, amount) => sum + amount, 0)).toBe(100);
  });

  it('accepts exact shares only when their integer total matches', () => {
    const expense = createExpense({
      ...common,
      splitMode: 'exact',
      shares: { a: 25, b: 25, c: 50 },
    }, members);
    expect(expense.shares).toEqual({ a: 25, b: 25, c: 50 });
    expect(() => createExpense({
      ...common,
      splitMode: 'exact',
      shares: { a: 25, b: 25, c: 49 },
    }, members)).toThrow(/add up to the expense total of ₹1\.00/);
  });

  it('rejects invalid totals, payer, and participants', () => {
    expect(() => createExpense({ ...common, totalPaise: 0, splitMode: 'equal' }, members)).toThrow();
    expect(() => createExpense({ ...common, payerId: 'outside', splitMode: 'equal' }, members)).toThrow();
    expect(() => createExpense({ ...common, participantIds: [], splitMode: 'equal' }, members)).toThrow();
    expect(() => createExpense({ ...common, participantIds: ['a', 'outside'], splitMode: 'equal' }, members)).toThrow();
  });
});