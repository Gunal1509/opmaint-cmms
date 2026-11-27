import { NextResponse } from 'next/server';
import { StateErrorCode } from '../permits/types';

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccessResponse<T> {
  data: T;
}

export function errorResponse(
  code: StateErrorCode | string,
  message: string,
  status: number = 400,
  details?: unknown
) {
  return NextResponse.json<ApiErrorResponse>(
    {
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  );
}

export function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json<ApiSuccessResponse<T>>({ data }, { status });
}

export function mapErrorCodeToStatus(code: StateErrorCode): number {
  switch (code) {
    case 'SELF_APPROVAL_FORBIDDEN':
    case 'WRONG_AREA':
    case 'FORBIDDEN_ROLE':
    case 'NOT_PERMIT_OWNER':
      return 403;
    case 'ILLEGAL_TRANSITION':
    case 'WORK_NOT_ALLOWED':
      return 409;
    case 'NOT_ALL_APPROVED':
    case 'BEFORE_START_TIME':
    case 'PERMIT_EXPIRED':
    case 'MANDATORY_REASON_REQUIRED':
    case 'SAFETY_VALIDATION_FAILED':
      return 422;
    default:
      return 400;
  }
}
