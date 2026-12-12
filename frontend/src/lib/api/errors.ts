export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly apiMessage: string | string[];
  readonly requestId: string | null;
  readonly details?: { available?: number };

  constructor(
    status: number,
    code: string,
    apiMessage: string | string[],
    requestId: string | null = null,
    details?: { available?: number },
  ) {
    const summary = Array.isArray(apiMessage) ? apiMessage.join(', ') : apiMessage;
    super(summary);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.apiMessage = apiMessage;
    this.requestId = requestId;
    this.details = details;
  }
}

export class NetworkError extends Error {
  constructor(message = "Can't reach the server. Check your connection and try again.") {
    super(message);
    this.name = 'NetworkError';
  }
}
