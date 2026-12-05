import { describe, expect, it } from 'vitest';
import { redact } from './redact.js';

describe('redact', () => {
  it('removes authentication material before logging', () => {
    expect(redact({
      authorization: 'tma secret',
      initData: 'raw',
      botToken: 'token',
      path: '/api/me',
      nested: { hash: 'abc', ok: true },
    })).toEqual({
      authorization: '[redacted]',
      initData: '[redacted]',
      botToken: '[redacted]',
      path: '/api/me',
      nested: { hash: '[redacted]', ok: true },
    });
  });
});
