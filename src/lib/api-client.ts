import type {
  ApiErrorCode,
  ApiErrorDetail,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
} from '@/lib/http/envelope';
import type {
  CreateMatchInput,
  MatchSummaryDto,
  UpdateMatchStatusInput,
} from '@/lib/validators/matches';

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

export function fetchTeamMatches(teamId: string): Promise<MatchSummaryDto[]> {
  return apiFetch<MatchSummaryDto[]>(`/api/v1/teams/${teamId}/matches`);
}

export function createTeamMatch(teamId: string, input: CreateMatchInput): Promise<MatchSummaryDto> {
  return apiFetch<MatchSummaryDto>(`/api/v1/teams/${teamId}/matches`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateMatchStatusRequest(
  matchId: string,
  input: UpdateMatchStatusInput,
): Promise<MatchSummaryDto> {
  return apiFetch<MatchSummaryDto>(`/api/v1/matches/${matchId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
