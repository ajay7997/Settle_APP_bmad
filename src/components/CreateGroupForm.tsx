import { useState, type FormEvent } from 'react';

interface CreateGroupFormProps {
  onCreate: (groupName: string, firstMemberName: string) => boolean;
}

export default function CreateGroupForm({ onCreate }: CreateGroupFormProps) {
  const [groupName, setGroupName] = useState('');
  const [memberName, setMemberName] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupName.trim() || !memberName.trim()) {
      setError('Add a group name and your name to get started.');
      return;
    }
    setError('');
    if (onCreate(groupName, memberName)) {
      setGroupName('');
      setMemberName('');
    }
  }

  return (
    <form className="create-group-form" onSubmit={submit}>
      <label>
        Group name
        <input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Weekend in Goa" />
      </label>
      <label>
        Your name
        <input value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder="Asha" />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary" type="submit">Create group <span aria-hidden="true">↗</span></button>
    </form>
  );
}