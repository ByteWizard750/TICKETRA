const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return 'Email is required.';
  }
  if (normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateRegisterPassword(password: string): string | null {
  if (password.length < 8 || password.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  return null;
}

export function validateLoginPassword(password: string): string | null {
  if (password.length === 0) {
    return 'Password is required.';
  }
  return null;
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 100) {
    return 'Name must be between 1 and 100 characters.';
  }
  return null;
}

export function validateTickets(tickets: number): string | null {
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 1_000_000) {
    return 'Ticket count must be a whole number from 1 to 1,000,000.';
  }
  return null;
}

export function validateSeatsAdd(seats: number): string | null {
  if (!Number.isInteger(seats) || seats < 1 || seats > 1_000_000) {
    return 'Seats to add must be a whole number from 1 to 1,000,000.';
  }
  return null;
}

export function validateSeatsCreate(seats: number): string | null {
  if (!Number.isInteger(seats) || seats < 0 || seats > 1_000_000) {
    return 'Seats available must be a whole number from 0 to 1,000,000.';
  }
  return null;
}

export function validateEventCode(code: string): string | null {
  const normalized = code.trim();
  if (normalized.length < 1 || normalized.length > 32) {
    return 'Event code must be between 1 and 32 characters.';
  }
  return null;
}

export function validateEventText(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 200) {
    return `${label} must be between 1 and 200 characters.`;
  }
  return null;
}

export function validateTicketPrice(price: number): string | null {
  if (!Number.isFinite(price) || price < 0) {
    return 'Ticket price must be 0 or greater.';
  }
  if (Math.round(price * 100) !== Number((price * 100).toFixed(6))) {
    return 'Ticket price can have at most 2 decimal places.';
  }
  return null;
}

export function validateFilterRanges(params: {
  minPrice?: string;
  maxPrice?: string;
  dateFrom?: string;
  dateTo?: string;
}): string | null {
  const hasMin = params.minPrice !== undefined && params.minPrice.trim() !== '';
  const hasMax = params.maxPrice !== undefined && params.maxPrice.trim() !== '';

  if (hasMin && hasMax) {
    const min = Number(params.minPrice);
    const max = Number(params.maxPrice);
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
      return 'Minimum price cannot exceed maximum price.';
    }
  }

  if (params.dateFrom && params.dateTo && params.dateFrom > params.dateTo) {
    return 'Start date cannot be after end date.';
  }

  return null;
}
