import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('shared expense workflow', () => {
  it('creates a group, records an expense, calculates a balance, and reloads it', async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);

    await user.type(screen.getByLabelText('Group name'), 'Goa trip');
    await user.type(screen.getByLabelText('Your name'), 'Asha');
    await user.click(screen.getByRole('button', { name: /Create group/ }));
    expect(await screen.findByRole('heading', { name: 'Goa trip' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add people/ }));
    await user.type(screen.getByRole('textbox', { name: 'New member name' }), 'Ben');
    await user.click(screen.getByRole('button', { name: 'Add member' }));
    expect(screen.getByText('2 members')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add expense/ }));
    await user.type(screen.getByLabelText('What was it for?'), 'Dinner');
    await user.type(screen.getByLabelText('Amount (₹)'), '10.00');
    await user.click(screen.getByRole('button', { name: /Save expense/ }));

    expect(within(screen.getByRole('region', { name: 'Group summary' })).getByText('₹10.00')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Who owes whom' })).getByText('Ben')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Who owes whom' })).getByText('₹5.00')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Group members' })).getByText('Asha')).toBeInTheDocument();

    firstRender.unmount();
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Goa trip' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Recent expenses' })).getByText('Dinner')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Who owes whom' })).getByText('₹5.00')).toBeInTheDocument();
  });

  it('shows invalid stored data rather than presenting an empty ledger', async () => {
    window.localStorage.setItem('splitwise:groups', '["missing"]');
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/ledger is missing/i);
  });

  it('keeps group details when browser storage rejects the save', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota exceeded');
    });
    render(<App />);

    await user.type(screen.getByLabelText('Group name'), 'Weekend away');
    await user.type(screen.getByLabelText('Your name'), 'Asha');
    await user.click(screen.getByRole('button', { name: /Create group/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i);
    expect(screen.getByLabelText('Group name')).toHaveValue('Weekend away');
    expect(screen.getByLabelText('Your name')).toHaveValue('Asha');
  });

  it('keeps a member name when browser storage rejects the save', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Group name'), 'Flat');
    await user.type(screen.getByLabelText('Your name'), 'Asha');
    await user.click(screen.getByRole('button', { name: /Create group/ }));
    await user.click(screen.getByRole('button', { name: /Add people/ }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota exceeded');
    });
    await user.type(screen.getByRole('textbox', { name: 'New member name' }), 'Ben');
    await user.click(screen.getByRole('button', { name: 'Add member' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i);
    expect(screen.getByRole('textbox', { name: 'New member name' })).toHaveValue('Ben');
  });

  it('rejects a mismatched exact split, then records exact shares', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Group name'), 'Flat');
    await user.type(screen.getByLabelText('Your name'), 'Asha');
    await user.click(screen.getByRole('button', { name: /Create group/ }));
    await user.click(screen.getByRole('button', { name: /Add people/ }));
    await user.type(screen.getByRole('textbox', { name: 'New member name' }), 'Ben');
    await user.click(screen.getByRole('button', { name: 'Add member' }));

    await user.click(screen.getByRole('button', { name: /Add expense/ }));
    await user.type(screen.getByLabelText('What was it for?'), 'Cab');
    await user.type(screen.getByLabelText('Amount (₹)'), '12.00');
    await user.click(screen.getByRole('button', { name: 'By amount' }));
    await user.type(screen.getByLabelText("Asha's share"), '7.00');
    await user.type(screen.getByLabelText("Ben's share"), '4.00');
    await user.click(screen.getByRole('button', { name: /Save expense/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/add up to the expense total/i);
    expect(within(screen.getByRole('region', { name: 'Group summary' })).getByText('₹0.00')).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Ben's share"));
    await user.type(screen.getByLabelText("Ben's share"), '5.00');
    await user.click(screen.getByRole('button', { name: /Save expense/ }));
    expect(within(screen.getByRole('region', { name: 'Who owes whom' })).getByText('₹5.00')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Recent expenses' })).getByText('Cab')).toBeInTheDocument();
  });
});