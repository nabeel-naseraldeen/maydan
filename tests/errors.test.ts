import { describe, expect, it } from 'vitest';
import { classifyFailure } from '../src/net/errors';

describe('online failure classes', () => {
  it('reports no connection when the device is offline', () => {
    expect(classifyFailure(new Error('anything'), false)).toBe('offline');
    expect(classifyFailure(new TypeError('Failed to fetch'))).toBe('offline');
  });

  it('recognises disabled anonymous sign-in', () => {
    expect(classifyFailure({ code: 'anonymous_provider_disabled', status: 422 })).toBe(
      'auth_unavailable',
    );
    expect(classifyFailure({ message: 'Anonymous sign-ins are disabled', status: 422 })).toBe(
      'auth_unavailable',
    );
  });

  it('recognises refusals from the server', () => {
    expect(classifyFailure({ code: '42501', message: 'permission denied for table rooms' })).toBe(
      'refused',
    );
    expect(classifyFailure({ status: 403, message: 'Forbidden' })).toBe('refused');
  });

  it('recognises timeouts', () => {
    expect(classifyFailure(new Error('TIMED_OUT'))).toBe('timeout');
  });

  it('falls back to unknown', () => {
    expect(classifyFailure(new Error('something odd'))).toBe('unknown');
  });
});
