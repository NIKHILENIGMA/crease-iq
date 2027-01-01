import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'GONE'
  | 'INTERNAL_ERROR';

export interface ApiSuccessEnvelope<T> {
  data: T;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: ApiErrorDetail[];

  constructor(code: ApiErrorCode, message: string, status: number, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200): NextResponse<ApiSuccessEnvelope<T>> {
  return NextResponse.json({ data }, { status });
}

export function created<T>(data: T): NextResponse<ApiSuccessEnvelope<T>> {
  return NextResponse.json({ data }, { status: 201 });
}

export function errorResponse(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: ApiErrorDetail[],
): NextResponse<ApiErrorEnvelope> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status },
  );
}

export function fromZodError(error: ZodError): NextResponse<ApiErrorEnvelope> {
  const details: ApiErrorDetail[] = error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
  return errorResponse('VALIDATION_ERROR', 'Invalid request payload', 400, details);
}

export function handleRouteError(error: unknown): NextResponse<ApiErrorEnvelope> {
  if (error instanceof AppError) {
    return errorResponse(error.code, error.message, error.status, error.details);
  }
  console.error('[API Internal Error]', error);
  return errorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500);
}
