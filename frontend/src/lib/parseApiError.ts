import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { ApiError } from "@/types";

const OFFLINE_ERROR = "You're offline. Check your internet connection and try again.";
const SERVER_DOWN_ERROR = "Can't reach the server. It may be down or restarting. Try again in a minute.";

/** 429 RATE_LIMITED (login, apply, search): say how long to wait instead of the backend's generic text. */
function rateLimitMessage(retryAfterSeconds: unknown): string {
  const seconds = typeof retryAfterSeconds === "number" && retryAfterSeconds > 0 ? Math.ceil(retryAfterSeconds) : 0;
  if (!seconds) return "Too many attempts. Please wait a moment and try again.";
  const wait = seconds < 60 ? `${seconds} second${seconds === 1 ? "" : "s"}` : `${Math.ceil(seconds / 60)} min`;
  return `Too many attempts. Please try again in ${wait}.`;
}

const asError =(error: unknown) => error as Partial<FetchBaseQueryError> & { data?: unknown; error?: string };

/** The backend's error code (e.g. "EMAIL_NOT_VERIFIED"), or undefined for network errors. */
export function getErrorCode(error: unknown): string | undefined {
  return (asError(error)?.data as Partial<ApiError> | undefined)?.code;
}

/** `ApiError.details` (e.g. {lockedUntil} on ACCOUNT_LOCKED), or undefined. */
export function getErrorDetails(error: unknown): Record<string, unknown> | undefined {
  return (asError(error)?.data as Partial<ApiError> | undefined)?.details;
}

/**
 * Turns any RTK Query error into a message a user can act on.
 * codeMap overrides the backend message for specific error codes, e.g. { ACCOUNT_LOCKED: "…" }.
 */
export function parseApiError(error: unknown, fallback: string, codeMap?: Record<string, string>): string {
  const err = asError(error);
  if (!err) return fallback;

  if (typeof err.status === "number") {
    const body = err.data as Partial<ApiError> | undefined;
    if (body?.code && codeMap?.[body.code]) return codeMap[body.code];
    if (body?.code === "RATE_LIMITED") return rateLimitMessage(body.details?.retryAfterSeconds);
    return body?.message ?? fallback;
  }

  // PARSING_ERROR = got HTML instead of JSON (proxy error page while the backend is down).
  if (err.status === "FETCH_ERROR" || err.status === "TIMEOUT_ERROR" || err.status === "PARSING_ERROR") {
    return typeof navigator !== "undefined" && !navigator.onLine ? OFFLINE_ERROR : SERVER_DOWN_ERROR;
  }

  return err.error ?? fallback;
}
