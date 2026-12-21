import type {
  ApiErrorCode,
  ApiErrorDetail,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
} from '@/lib/http/envelope';

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: ApiErrorDetail[];

  constructor(code: ApiErrorCode, message: string, status: number, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  const json: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errPayload = json as ApiErrorEnvelope | null;
    const code = errPayload?.error?.code ?? 'INTERNAL_ERROR';
    const message = errPayload?.error?.message ?? 'Request failed';
    throw new ApiClientError(code, message, response.status, errPayload?.error?.details);
  }

  const successPayload = json as ApiSuccessEnvelope<T>;
  return successPayload.data;
}
