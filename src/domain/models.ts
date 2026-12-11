export type MemberId = string;

export interface Member {
  id: MemberId;
  name: string;
}

export interface Expense {
  id: string;
  description: string;
  totalPaise: number;
  payerId: MemberId;
  participantIds: MemberId[];
  splitMode: 'equal' | 'exact';
  shares: Record<MemberId, number>;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  createdAt: string;
  members: Member[];
  expenses: Expense[];
}

export interface Transfer {
  fromMemberId: MemberId;
  toMemberId: MemberId;
  amountPaise: number;
}