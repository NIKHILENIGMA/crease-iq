import type {
  ApiErrorCode,
  ApiErrorDetail,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
} from '@/lib/http/envelope';
import type {
  AnalyticsOverviewDto,
  AnalyticsOverviewQuery,
  AnalyticsTrendsDto,
  AnalyticsTrendsQuery,
} from '@/lib/validators/analytics';
import type {
  ListTeamEmailLogsResponseDto,
  SendTeamEmailInput,
  SendTeamEmailResponseDto,
} from '@/lib/validators/emails';
import type { CreateEventInput, TeamEventDto, UpdateEventInput } from '@/lib/validators/events';
import type {
  CreateMatchInput,
  MatchSummaryDto,
  UpdateMatchStatusInput,
} from '@/lib/validators/matches';
import type { LiveScoreboardDto, MatchScorecardDto } from '@/lib/validators/scoreboard';
import type {
  InningsTotalsDto,
  ScorerStateDto,
  SyncDeliveriesInput,
  SyncDeliveriesResultDto,
  UndoDeliveryResultDto,
  UpdateLastDeliveryInput,
} from '@/lib/validators/scoring';
import type { ProfileSettingsDto, UpdateProfileSettingsInput } from '@/lib/validators/settings';
import type {
  CloudinarySignatureDto,
  TeamRole,
  TeamSummaryDto,
  UpdateTeamInput,
} from '@/lib/validators/teams';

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

export function fetchScorerState(matchId: string): Promise<ScorerStateDto> {
  return apiFetch<ScorerStateDto>(`/api/v1/matches/${matchId}/scorer-state`);
}

export function syncInningsDeliveries(
  matchId: string,
  inningsId: string,
  input: SyncDeliveriesInput,
): Promise<SyncDeliveriesResultDto> {
  return apiFetch<SyncDeliveriesResultDto>(
    `/api/v1/matches/${matchId}/innings/${inningsId}/deliveries/sync`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function undoInningsDelivery(
  matchId: string,
  inningsId: string,
): Promise<UndoDeliveryResultDto> {
  return apiFetch<UndoDeliveryResultDto>(`/api/v1/matches/${matchId}/innings/${inningsId}/undo`, {
    method: 'POST',
  });
}

export function updateLastInningsDelivery(
  matchId: string,
  inningsId: string,
  input: UpdateLastDeliveryInput,
): Promise<InningsTotalsDto> {
  return apiFetch<InningsTotalsDto>(
    `/api/v1/matches/${matchId}/innings/${inningsId}/last-delivery`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
}

export function completeInningsRequest(
  matchId: string,
  inningsId: string,
): Promise<{ inningsTotals: InningsTotalsDto; matchStatus: 'live' | 'completed' }> {
  return apiFetch<{ inningsTotals: InningsTotalsDto; matchStatus: 'live' | 'completed' }>(
    `/api/v1/matches/${matchId}/innings/${inningsId}/complete`,
    { method: 'POST' },
  );
}

export function fetchLiveScoreboard(matchId: string): Promise<LiveScoreboardDto> {
  return apiFetch<LiveScoreboardDto>(`/api/v1/matches/${matchId}/live`, {
    cache: 'no-store',
  });
}

export function fetchMatchScorecard(matchId: string): Promise<MatchScorecardDto> {
  return apiFetch<MatchScorecardDto>(`/api/v1/matches/${matchId}/scorecard`, {
    cache: 'no-store',
  });
}

export function fetchAnalyticsOverview(
  teamId: string,
  query: AnalyticsOverviewQuery = {},
): Promise<AnalyticsOverviewDto> {
  const params = new URLSearchParams();
  if (query.playerId) params.set('playerId', query.playerId);
  if (query.matchId) params.set('matchId', query.matchId);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  const qs = params.toString();
  return apiFetch<AnalyticsOverviewDto>(
    `/api/v1/teams/${teamId}/analytics/overview${qs ? `?${qs}` : ''}`,
    { cache: 'no-store' },
  );
}

export function fetchAnalyticsTrends(
  teamId: string,
  query: Partial<AnalyticsTrendsQuery> = {},
): Promise<AnalyticsTrendsDto> {
  const params = new URLSearchParams();
  if (query.matchId) params.set('matchId', query.matchId);
  if (query.playerId) params.set('playerId', query.playerId);
  if (query.lastN !== undefined) params.set('lastN', String(query.lastN));
  const qs = params.toString();
  return apiFetch<AnalyticsTrendsDto>(
    `/api/v1/teams/${teamId}/analytics/trends${qs ? `?${qs}` : ''}`,
    { cache: 'no-store' },
  );
}

export function fetchProfileSettings(): Promise<ProfileSettingsDto> {
  return apiFetch<ProfileSettingsDto>('/api/v1/settings/profile', {
    cache: 'no-store',
  });
}

export function updateProfileSettings(
  input: UpdateProfileSettingsInput,
): Promise<ProfileSettingsDto> {
  return apiFetch<ProfileSettingsDto>('/api/v1/settings/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchAvatarUploadSignature(): Promise<CloudinarySignatureDto> {
  return apiFetch<CloudinarySignatureDto>('/api/v1/uploads/logo-signature', {
    method: 'POST',
    body: JSON.stringify({ purpose: 'avatar' }),
  });
}

export function kickTeamMemberRequest(
  teamId: string,
  memberId: string,
): Promise<{ memberId: string; userId: string; removed: true }> {
  return apiFetch<{ memberId: string; userId: string; removed: true }>(
    `/api/v1/teams/${teamId}/members/${memberId}`,
    { method: 'DELETE' },
  );
}

export function softDeleteMatchRequest(
  matchId: string,
): Promise<{ id: string; deletedAt: string }> {
  return apiFetch<{ id: string; deletedAt: string }>(`/api/v1/matches/${matchId}`, {
    method: 'DELETE',
  });
}

export function fetchTeamEvents(
  teamId: string,
): Promise<{ role: TeamRole; events: TeamEventDto[] }> {
  return apiFetch<{ role: TeamRole; events: TeamEventDto[] }>(`/api/v1/teams/${teamId}/events`, {
    cache: 'no-store',
  });
}

export function createTeamEventRequest(
  teamId: string,
  input: CreateEventInput,
): Promise<{ event: TeamEventDto }> {
  return apiFetch<{ event: TeamEventDto }>(`/api/v1/teams/${teamId}/events`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTeamEventRequest(
  teamId: string,
  eventId: string,
  input: UpdateEventInput,
): Promise<{ event: TeamEventDto }> {
  return apiFetch<{ event: TeamEventDto }>(`/api/v1/teams/${teamId}/events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteTeamEventRequest(
  teamId: string,
  eventId: string,
): Promise<{ deleted: true }> {
  return apiFetch<{ deleted: true }>(`/api/v1/teams/${teamId}/events/${eventId}`, {
    method: 'DELETE',
  });
}

export function fetchTeamEmailLogs(teamId: string): Promise<ListTeamEmailLogsResponseDto> {
  return apiFetch<ListTeamEmailLogsResponseDto>(`/api/v1/teams/${teamId}/emails`, {
    cache: 'no-store',
  });
}

export function sendTeamEmail(
  teamId: string,
  input: SendTeamEmailInput,
): Promise<SendTeamEmailResponseDto> {
  return apiFetch<SendTeamEmailResponseDto>(`/api/v1/teams/${teamId}/emails`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTeamRequest(teamId: string, input: UpdateTeamInput): Promise<TeamSummaryDto> {
  return apiFetch<TeamSummaryDto>(`/api/v1/teams/${teamId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
