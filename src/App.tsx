import { useEffect, useState } from 'react';
import { calculateTransfers } from './domain/balances';
import { formatPaise } from './domain/money';
import type { Expense, Group, Member } from './domain/models';
import { GroupRepository } from './data/groupRepository';
import CreateGroupForm from './components/CreateGroupForm';
import ExpenseForm from './components/ExpenseForm';
import MemberForm from './components/MemberForm';
import './styles.css';

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');
}

export default function App() {
  const [repository] = useState(() => new GroupRepository());
  const [groups, setGroups] = useState<Group[]>([]);
  const [activeGroupId, setActiveGroupId] = useState('');
  const [storageError, setStorageError] = useState('');
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedGroups = repository.loadGroups();
      setGroups(savedGroups);
      setActiveGroupId(savedGroups[0]?.id ?? '');
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Could not load saved groups.');
    } finally {
      setLoaded(true);
    }
  }, [repository]);

  const activeGroup = groups.find((group) => group.id === activeGroupId);

  function persistGroup(group: Group) {
    try {
      repository.saveGroup(group);
      setGroups((current) => {
        const exists = current.some((saved) => saved.id === group.id);
        return exists ? current.map((saved) => saved.id === group.id ? group : saved) : [...current, group];
      });
      setActiveGroupId(group.id);
      setStorageError('');
      return true;
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Could not save this group.');
      return false;
    }
  }

  function createGroup(name: string, firstMemberName: string): boolean {
    const member: Member = { id: makeId(), name: firstMemberName.trim() };
    const group: Group = {
      id: makeId(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
      members: [member],
      expenses: [],
    };
    return persistGroup(group);
  }

  function addMember(name: string): boolean {
    if (!activeGroup) return false;
    const member: Member = { id: makeId(), name: name.trim() };
    const saved = persistGroup({ ...activeGroup, members: [...activeGroup.members, member] });
    if (saved) {
      setShowMemberForm(false);
    }
    return saved;
  }

  function addExpense(expense: Expense) {
    if (!activeGroup) return;
    if (persistGroup({ ...activeGroup, expenses: [expense, ...activeGroup.expenses] })) {
      setShowExpenseForm(false);
    }
  }

  if (!loaded) return <main className="loading-screen" aria-label="Loading groups">Loading your groups…</main>;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Settle home"><span className="brand-mark">s.</span><span>settle</span></a>
        <div className="sidebar-label">Your space</div>
        <nav className="group-navigation" aria-label="Groups">
          {groups.map((group, index) => (
            <button
              key={group.id}
              className={`group-nav-item ${group.id === activeGroupId ? 'active' : ''}`}
              onClick={() => { setActiveGroupId(group.id); setShowExpenseForm(false); setShowMemberForm(false); }}
            >
              <span className={`group-glyph glyph-${index % 4}`} aria-hidden="true">{initials(group.name).slice(0, 1)}</span>
              <span className="group-nav-copy"><strong>{group.name}</strong><small>{group.members.length} {group.members.length === 1 ? 'person' : 'people'}</small></span>
              <span className="nav-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footnote"><span className="local-dot" />Saved only in this browser</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Shared expenses</span><span aria-hidden="true">/</span><strong>{activeGroup?.name ?? 'Your groups'}</strong></div>
          <div className="local-badge"><span className="local-dot" />Private space</div>
        </header>

        {storageError && <div className="storage-alert" role="alert"><span aria-hidden="true">!</span>{storageError}</div>}

        {!activeGroup ? (
          <section className="welcome-layout">
            <div className="welcome-copy">
              <p className="eyebrow">A clearer way to share</p>
              <h1>Good times,<br /><em>fairly split.</em></h1>
              <p className="welcome-description">Keep the group tab tidy. Record what you spend, and settle up when it suits you.</p>
              <div className="welcome-rule"><span>01</span><span>Make a group, then bring everyone in.</span></div>
              <div className="welcome-rule"><span>02</span><span>Log expenses. We will do the arithmetic.</span></div>
            </div>
            <section className="create-panel" aria-labelledby="create-heading">
              <div className="panel-kicker"><span>START A SHARED TAB</span><span aria-hidden="true">✳</span></div>
              <h2 id="create-heading">Create your first group</h2>
              <p>Begin with a name and one person. You can add everyone else next.</p>
              <CreateGroupForm onCreate={createGroup} />
            </section>
          </section>
        ) : (
          <div className="group-workspace">
            <section className="group-heading">
              <div className="group-title-block">
                <p className="eyebrow">GROUP LEDGER <span className="title-dot">·</span> CREATED {new Date(activeGroup.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase()}</p>
                <h1>{activeGroup.name}</h1>
                <div className="member-avatars" aria-label={`${activeGroup.members.length} group members`}>
                  {activeGroup.members.slice(0, 5).map((member, index) => <span className={`avatar avatar-${index % 4}`} key={member.id} title={member.name}>{initials(member.name)}</span>)}
                  <span className="member-count">{activeGroup.members.length} {activeGroup.members.length === 1 ? 'member' : 'members'}</span>
                </div>
              </div>
              <div className="heading-actions">
                <button className="button button-quiet" onClick={() => { setShowMemberForm((open) => !open); setShowExpenseForm(false); }}><span aria-hidden="true">＋</span> Add people</button>
                <button className="button button-primary" onClick={() => { setShowExpenseForm(true); setShowMemberForm(false); }}><span aria-hidden="true">＋</span> Add expense</button>
              </div>
            </section>

            {showMemberForm && <section className="member-entry-panel"><div><p className="eyebrow">GROW THE GROUP</p><h2>Add someone</h2></div><MemberForm onAdd={addMember} /></section>}
            {showExpenseForm && <ExpenseForm key={activeGroup.id} members={activeGroup.members} onAdd={addExpense} onCancel={() => setShowExpenseForm(false)} />}

            <section className="summary-strip" aria-label="Group summary">
              <div><span className="summary-label">Recorded so far</span><strong>{formatPaise(activeGroup.expenses.reduce((total, expense) => total + expense.totalPaise, 0))}</strong></div>
              <div><span className="summary-label">Expenses</span><strong>{String(activeGroup.expenses.length).padStart(2, '0')}</strong></div>
              <div><span className="summary-label">People in the group</span><strong>{String(activeGroup.members.length).padStart(2, '0')}</strong></div>
            </section>

            <div className="ledger-grid">
              <section className="ledger-section balance-section" aria-label="Who owes whom">
                <div className="section-heading"><div><p className="eyebrow">THE CLEAN-UP</p><h2>Who owes whom</h2></div><span className="section-index">01</span></div>
                {(() => {
                  const transfers = calculateTransfers(activeGroup.members, activeGroup.expenses);
                  return transfers.length === 0
                    ? <div className="even-state"><span className="even-mark">✓</span><div><strong>All square</strong><p>No outstanding balances in this group.</p></div></div>
                    : <ul className="transfer-list">{transfers.map((transfer, index) => {
                      const from = activeGroup.members.find((member) => member.id === transfer.fromMemberId)!;
                      const to = activeGroup.members.find((member) => member.id === transfer.toMemberId)!;
                      return <li className="transfer-row" key={`${transfer.fromMemberId}-${transfer.toMemberId}-${index}`}><span className="transfer-from">{from.name}</span><span className="transfer-arrow" aria-label="owes">→</span><span className="transfer-to">{to.name}</span><strong>{formatPaise(transfer.amountPaise)}</strong></li>;
                    })}</ul>;
                })()}
                <p className="balance-note">Transfers are simplified from the full expense ledger.</p>
              </section>

              <section className="ledger-section people-section" aria-label="Group members">
                <div className="section-heading"><div><p className="eyebrow">AT THIS TABLE</p><h2>Group members</h2></div><span className="section-index">02</span></div>
                <ul className="people-list">{activeGroup.members.map((member, index) => <li key={member.id}><span className={`avatar avatar-${index % 4}`}>{initials(member.name)}</span><span>{member.name}</span><span className="member-role">MEMBER</span></li>)}</ul>
              </section>

              <section className="ledger-section activity-section" aria-label="Recent expenses">
                <div className="section-heading"><div><p className="eyebrow">THE LEDGER</p><h2>Recent expenses</h2></div><span className="section-index">03</span></div>
                {activeGroup.expenses.length === 0
                  ? <div className="empty-ledger"><span aria-hidden="true">↳</span><p>No expenses yet. Add the first one to start your ledger.</p></div>
                  : <ul className="expense-list">{activeGroup.expenses.map((expense) => {
                    const payer = activeGroup.members.find((member) => member.id === expense.payerId);
                    return <li className="expense-row" key={expense.id}><span className="expense-icon" aria-hidden="true">{expense.description.trim()[0]?.toUpperCase()}</span><div className="expense-copy"><strong>{expense.description}</strong><small>Paid by {payer?.name ?? 'Unknown'} · Split {expense.splitMode === 'equal' ? 'equally' : 'by amount'}</small></div><strong className="expense-total">{formatPaise(expense.totalPaise)}</strong></li>;
                  })}</ul>}
              </section>
            </div>
          </div>
        )}
        <footer className="page-footer"><span>SETTLE · SHARED, SIMPLIFIED</span><span>Local to this browser</span></footer>
      </main>
    </div>
  );
}