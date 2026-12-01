import { classifyFailure, type FailureKind } from '../net/errors';
import { t } from './strings';

const MESSAGES: Record<FailureKind, string> = {
  offline: t.needInternet,
  auth_unavailable: t.authUnavailable,
  refused: t.serverRefused,
  timeout: t.serverTimeout,
  unknown: t.genericError,
};

/** Arabic message for an error from an online action. */
export function failureMessage(err: unknown): string {
  return MESSAGES[classifyFailure(err, typeof navigator === 'undefined' || navigator.onLine)];
}
