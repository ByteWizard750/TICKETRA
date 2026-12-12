const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function totalPaise(unitPrice: number, tickets: number): number {
  return toPaise(unitPrice) * tickets;
}

export function formatPaise(paise: number): string {
  return INR_FORMATTER.format(paise / 100);
}

export function formatInr(amount: number): string {
  return INR_FORMATTER.format(amount);
}
