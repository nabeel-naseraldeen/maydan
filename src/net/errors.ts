/** Kinds of online failure, each shown to players with its own Arabic message. */
export type FailureKind = 'offline' | 'auth_unavailable' | 'refused' | 'timeout' | 'unknown';

interface ErrorLike {
  code?: unknown;
  status?: unknown;
  message?: unknown;
  name?: unknown;
}

/** Classify an error thrown by the room backend (Supabase auth, database or realtime). */
export function classifyFailure(err: unknown, online = true): FailureKind {
  if (!online) return 'offline';
  const e = (typeof err === 'object' && err !== null ? err : { message: String(err) }) as ErrorLike;
  const code = String(e.code ?? '');
  const status = Number(e.status ?? 0);
  const message = String(e.message ?? '').toLowerCase();
  if (
    code === 'anonymous_provider_disabled' ||
    message.includes('anonymous sign-ins are disabled')
  ) {
    return 'auth_unavailable';
  }
  if (
    message.includes('timed_out') ||
    message.includes('timed out') ||
    message.includes('timeout')
  ) {
    return 'timeout';
  }
  if (
    status === 401 ||
    status === 403 ||
    code === '42501' ||
    code === 'PGRST301' ||
    message.includes('permission denied')
  ) {
    return 'refused';
  }
  if (e.name === 'TypeError' && message.includes('fetch')) return 'offline';
  if (message.includes('failed to fetch') || message.includes('network')) return 'offline';
  return 'unknown';
}
