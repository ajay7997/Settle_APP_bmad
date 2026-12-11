import { validateExpense } from '../domain/expenses';
import type { Expense, Group, Member } from '../domain/models';

const GROUP_INDEX_KEY = 'splitwise:groups';
const GROUP_KEY_PREFIX = 'splitwise:group:';

export class GroupStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GroupStorageError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new GroupStorageError(`Saved group data has an invalid ${label}.`);
  }
  return value;
}

function validateGroup(value: unknown): Group {
  if (!isRecord(value) || !Array.isArray(value.members) || !Array.isArray(value.expenses)) {
    throw new GroupStorageError('Saved group data is incomplete or invalid.');
  }
  const id = requireString(value.id, 'group ID');
  const name = requireString(value.name, 'group name');
  const createdAt = requireString(value.createdAt, 'creation date');
  if (value.members.length === 0) {
    throw new GroupStorageError('Saved group must contain at least one member.');
  }
  const members: Member[] = value.members.map((member) => {
    if (!isRecord(member)) throw new GroupStorageError('Saved group has an invalid member.');
    return {
      id: requireString(member.id, 'member ID'),
      name: requireString(member.name, 'member name'),
    };
  });
  if (new Set(members.map((member) => member.id)).size !== members.length) {
    throw new GroupStorageError('Saved group contains duplicate members.');
  }

  const expenses: Expense[] = value.expenses.map((entry) => {
    if (
      !isRecord(entry) ||
      !Array.isArray(entry.participantIds) ||
      !isRecord(entry.shares) ||
      (entry.splitMode !== 'equal' && entry.splitMode !== 'exact')
    ) {
      throw new GroupStorageError('Saved group contains an invalid expense.');
    }
    const expense = {
      id: requireString(entry.id, 'expense ID'),
      description: requireString(entry.description, 'expense description'),
      totalPaise: entry.totalPaise as number,
      payerId: requireString(entry.payerId, 'expense payer'),
      participantIds: entry.participantIds.map((participantId) =>
        requireString(participantId, 'expense participant'),
      ),
      splitMode: entry.splitMode,
      shares: entry.shares as Record<string, number>,
      createdAt: requireString(entry.createdAt, 'expense date'),
    } satisfies Expense;
    try {
      validateExpense(expense, members);
    } catch (error) {
      throw new GroupStorageError('Saved group contains an invalid expense.', { cause: error });
    }
    return expense;
  });
  if (new Set(expenses.map((expense) => expense.id)).size !== expenses.length) {
    throw new GroupStorageError('Saved group contains duplicate expenses.');
  }
  const ledgerTotal = expenses.reduce((total, expense) => total + expense.totalPaise, 0);
  if (!Number.isSafeInteger(ledgerTotal)) {
    throw new GroupStorageError('Saved group total exceeds the supported paise range.');
  }
  return { id, name, createdAt, members, expenses };
}

export class GroupRepository {
  constructor(private readonly suppliedStorage?: Storage) {}

  private get storage(): Storage {
    try {
      return this.suppliedStorage ?? window.localStorage;
    } catch (error) {
      throw new GroupStorageError('Browser storage is unavailable.', { cause: error });
    }
  }

  loadGroups(): Group[] {
    try {
      const rawIndex = this.storage.getItem(GROUP_INDEX_KEY);
      if (rawIndex === null) return [];
      const ids: unknown = JSON.parse(rawIndex);
      if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string') || new Set(ids).size !== ids.length) {
        throw new GroupStorageError('Saved group index is invalid.');
      }
      return ids.map((id) => {
        const rawGroup = this.storage.getItem(`${GROUP_KEY_PREFIX}${id}`);
        if (rawGroup === null) throw new GroupStorageError('A saved group ledger is missing.');
        const group = validateGroup(JSON.parse(rawGroup));
        if (group.id !== id) throw new GroupStorageError('Saved group ID does not match its ledger key.');
        return group;
      });
    } catch (error) {
      if (error instanceof GroupStorageError) throw error;
      throw new GroupStorageError('Could not read saved groups from browser storage.', { cause: error });
    }
  }

  saveGroup(group: Group): void {
    const validated = validateGroup(group);
    try {
      const currentGroups = this.loadGroups();
      const ids = currentGroups.map((current) => current.id);
      if (!ids.includes(validated.id)) ids.push(validated.id);
      this.storage.setItem(`${GROUP_KEY_PREFIX}${validated.id}`, JSON.stringify(validated));
      this.storage.setItem(GROUP_INDEX_KEY, JSON.stringify(ids));
    } catch (error) {
      if (error instanceof GroupStorageError) throw error;
      throw new GroupStorageError('Could not save this group to browser storage.', { cause: error });
    }
  }
}