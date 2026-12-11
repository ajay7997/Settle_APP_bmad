import { useState, type FormEvent } from 'react';

interface MemberFormProps {
  onAdd: (name: string) => boolean;
}

export default function MemberForm({ onAdd }: MemberFormProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter a member name.');
      return;
    }
    if (onAdd(name)) {
      setName('');
      setError('');
    }
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <label>
        <span className="visually-hidden">New member name</span>
        <input aria-label="New member name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Add someone to the group" />
      </label>
      <button className="button button-quiet" type="submit">Add member</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}