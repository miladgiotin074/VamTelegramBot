const SECRET_KEYS = ['authorization', 'initdata', 'initData', 'botToken', 'token', 'hash', 'password'];

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (!value || typeof value !== 'object') return value;
  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    output[key] = SECRET_KEYS.some((secret) => secret.toLowerCase() === key.toLowerCase())
      ? '[redacted]'
      : redact(entry);
  }
  return output;
}
