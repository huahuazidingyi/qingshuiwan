import { describe, expect, it } from 'vitest';
import {
  createOpaqueToken,
  createOrderCode,
  createOrderNo,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../src/common/crypto.js';

describe('password hashing', () => {
  it('hashes and verifies the original password', async () => {
    const stored = await hashPassword('secret-123');
    expect(stored).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    await expect(verifyPassword('secret-123', stored)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const stored = await hashPassword('secret-123');
    await expect(verifyPassword('wrong-password', stored)).resolves.toBe(false);
  });

  it('rejects malformed stored hashes', async () => {
    await expect(verifyPassword('secret', 'plain-text')).resolves.toBe(false);
  });
});

describe('token and order helpers', () => {
  it('creates opaque tokens with enough entropy and a stable hash', () => {
    const a = createOpaqueToken();
    const b = createOpaqueToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(40);
    expect(hashToken(a)).toBe(hashToken(a));
    expect(hashToken(a)).not.toBe(hashToken(b));
  });

  it('creates prefixed order codes and daily order numbers', () => {
    expect(createOrderCode()).toMatch(/^QSW[A-Z0-9]+$/);
    expect(createOrderCode('TEST')).toMatch(/^TEST[A-Z0-9]+$/);
    expect(createOrderNo()).toMatch(/^R\d{8}\d{6}$/);
  });
});