const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function parseRupeesToPaise(value: string): number {
  const normalized = value.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) {
    throw new Error('Enter an amount with no more than two decimal places.');
  }

  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? '').padEnd(2, '0'));
  const totalPaise = rupees * 100 + paise;
  if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Enter an amount greater than zero within the supported range.');
  }
  return totalPaise;
}

export function formatPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new Error('Amount must be a safe integer number of paise.');
  }
  return INR_FORMATTER.format(paise / 100);
}