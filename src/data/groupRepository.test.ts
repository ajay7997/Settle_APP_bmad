import { describe, expect, it } from 'vitest';
import { GroupRepository, GroupStorageError } from './groupRepository';
import type { Group } from '../domain/models';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

const group: Group = {
  id: 'group-one',
  name: 'Weekend away',
  createdAt: '2026-12-11T00:00:00.000Z',
  members: [{ id: 'member-one', name: 'Asha' }],
  expenses: [],
};

describe('GroupRepository', () => {
  it('stores each group ledger separately and reloads the same data', () => {
    const storage = memoryStorage();
    const repository = new GroupRepository(storage);
    repository.saveGroup(group);
    repository.saveGroup({ ...group, id: 'group-two', name: 'Household' });
    expect(repository.loadGroups()).toEqual([
      group,
      { ...group, id: 'group-two', name: 'Household' },
    ]);
    expect(storage.getItem('splitwise:group:group-one')).not.toBeNull();
    expect(storage.getItem('splitwise:group:group-two')).not.toBeNull();
  });

  it('surfaces malformed saved data instead of hiding it', () => {
    const storage = memoryStorage();
    storage.setItem('splitwise:groups', '["missing-ledger"]');
    expect(() => new GroupRepository(storage).loadGroups()).toThrow(GroupStorageError);
  });

  it('surfaces browser storage write failures', () => {
    const storage = memoryStorage();
    storage.setItem = () => { throw new Error('quota exceeded'); };
    expect(() => new GroupRepository(storage).saveGroup(group)).toThrow(/Could not save/);
  });
});