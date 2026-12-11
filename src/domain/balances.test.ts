import { describe, expect, it } from 'vitest';
import { calculateTransfers } from './balances';
import { createExpense } from './expenses';
import type { Member } from './models';

const members: Member[] = [
  { id: 'a', name: 'Asha' },
  { id: 'b', name: 'Ben' },
  { id: 'c', name: 'Chen' },
];

function expense(id: string, payerId: string, amount: number, participants: string[]) {
  return createExpense({
    id,
    description: id,
    totalPaise: amount,
    payerId,
    participantIds: participants,
    splitMode: 'equal',
    createdAt: '2026-12-11T00:00:00.000Z',
  }, members);
}

describe('calculateTransfers', () => {
  it('nets offsetting balances and omits a zero-balance member', () => {
    const transfers = calculateTransfers(members, [
      expense('one', 'a', 300, ['a', 'b', 'c']),
      expense('two', 'b', 200, ['a', 'b']),
    ]);
    expect(transfers).toEqual([
      { fromMemberId: 'c', toMemberId: 'a', amountPaise: 100 },
    ]);
  });

  it('simplifies balances into exact paise transfers', () => {
    const transfers = calculateTransfers(members, [expense('one', 'a', 100, ['a', 'b', 'c'])]);
    expect(transfers).toEqual([
      { fromMemberId: 'b', toMemberId: 'a', amountPaise: 33 },
      { fromMemberId: 'c', toMemberId: 'a', amountPaise: 33 },
    ]);
  });

  it('rejects invalid expense data instead of changing balances', () => {
    const invalid = { ...expense('one', 'a', 100, ['a', 'b']), shares: { a: 50, b: 49 } };
    expect(() => calculateTransfers(members, [invalid])).toThrow();
    const unexpectedShare = { ...expense('two', 'a', 100, ['a', 'b']), shares: { a: 50, b: 50, c: 0 } };
    expect(() => calculateTransfers(members, [unexpectedShare])).toThrow(/match the selected participants/);
  });
});