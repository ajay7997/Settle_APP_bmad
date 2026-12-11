import { useState, type FormEvent } from 'react';
import { createExpense } from '../domain/expenses';
import { parseRupeesToPaise } from '../domain/money';
import type { Expense, Member } from '../domain/models';

interface ExpenseFormProps {
  members: Member[];
  onAdd: (expense: Expense) => void;
  onCancel: () => void;
}

function parseShare(value: string): number {
  if (/^0(?:\.0{1,2})?$/.test(value.trim())) return 0;
  return parseRupeesToPaise(value);
}

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ExpenseForm({ members, onAdd, onCancel }: ExpenseFormProps) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [payerId, setPayerId] = useState(members[0]?.id ?? '');
  const [participantIds, setParticipantIds] = useState(members.map((member) => member.id));
  const [splitMode, setSplitMode] = useState<'equal' | 'exact'>('equal');
  const [exactShares, setExactShares] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  function toggleParticipant(memberId: string) {
    setParticipantIds((selected) => selected.includes(memberId)
      ? selected.filter((id) => id !== memberId)
      : [...selected, memberId]);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const totalPaise = parseRupeesToPaise(amount);
      const shares = splitMode === 'exact'
        ? Object.fromEntries(participantIds.map((id) => [id, parseShare(exactShares[id] ?? '')]))
        : undefined;
      const expense = createExpense({
        id: makeId(),
        description,
        totalPaise,
        payerId,
        participantIds,
        splitMode,
        shares,
        createdAt: new Date().toISOString(),
      }, members);
      onAdd(expense);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'This expense could not be saved.');
    }
  }

  return (
    <form className="expense-form" onSubmit={submit}>
      <div className="form-heading">
        <div>
          <p className="eyebrow">New entry</p>
          <h2>Record an expense</h2>
        </div>
        <button className="icon-button" type="button" aria-label="Close expense form" onClick={onCancel}>×</button>
      </div>
      <div className="form-grid">
        <label className="field-wide">
          What was it for?
          <input autoFocus value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Dinner, groceries, tickets…" />
        </label>
        <label>
          Amount (₹)
          <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
        </label>
        <label>
          Paid by
          <select value={payerId} onChange={(event) => setPayerId(event.target.value)}>
            {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="split-fieldset">
        <legend>Split method</legend>
        <div className="segmented-control">
          <button type="button" className={splitMode === 'equal' ? 'selected' : ''} aria-pressed={splitMode === 'equal'} onClick={() => setSplitMode('equal')}>Equally</button>
          <button type="button" className={splitMode === 'exact' ? 'selected' : ''} aria-pressed={splitMode === 'exact'} onClick={() => setSplitMode('exact')}>By amount</button>
        </div>
      </fieldset>
      <fieldset className="participant-fieldset">
        <legend>Shared with</legend>
        <div className="participant-list">
          {members.map((member) => (
            <label className="participant-row" key={member.id}>
              <span><input type="checkbox" checked={participantIds.includes(member.id)} onChange={() => toggleParticipant(member.id)} />{member.name}</span>
              {splitMode === 'exact' && participantIds.includes(member.id) && (
                <span className="share-input"><span>₹</span><input
                  aria-label={`${member.name}'s share`}
                  inputMode="decimal"
                  placeholder="0.00"
                  value={exactShares[member.id] ?? ''}
                  onChange={(event) => setExactShares((current) => ({ ...current, [member.id]: event.target.value }))}
                /></span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit">Save expense <span aria-hidden="true">↗</span></button>
      </div>
    </form>
  );
}