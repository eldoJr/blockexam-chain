import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { combine, split } from 'shamir-secret-sharing';
import { canonical, hashPassword, open, randomKey, seal, verifyPassword } from '../src/lib/crypto.ts';

// OpenSSL words GCM tag failures differently across versions.
const AUTH_FAIL = /unable to authenticate|bad decrypt/i;

describe('crypto', () => {
  it('AES-256-GCM round-trips and rejects any tampering', () => {
    const key = randomKey();
    const sealed = seal(key, Buffer.from('question 1: what is 2 + 2?'), 'paper-1');
    assert.equal(open(key, sealed, 'paper-1').toString(), 'question 1: what is 2 + 2?');

    const flipped = Buffer.from(sealed.ciphertext);
    flipped[0]! ^= 1;
    assert.throws(() => open(key, { ...sealed, ciphertext: flipped }, 'paper-1'), AUTH_FAIL);
    assert.throws(() => open(key, sealed, 'paper-2'), AUTH_FAIL, 'associated data binds the ciphertext to its paper');
    assert.throws(() => open(randomKey(), sealed, 'paper-1'), AUTH_FAIL);
  });

  it('Shamir 3-of-5: any 3 shards rebuild the key, 2 do not', async () => {
    const key = new Uint8Array(randomKey());
    const shards = await split(key, 5, 3);
    assert.deepEqual(await combine([shards[0]!, shards[2]!, shards[4]!]), key);
    assert.deepEqual(await combine([shards[1]!, shards[3]!, shards[4]!]), key);
    assert.notDeepEqual(await combine([shards[0]!, shards[1]!]), key);
  });

  it('scrypt password hashes verify and differ per salt', async () => {
    const a = await hashPassword('s3cret');
    const b = await hashPassword('s3cret');
    assert.notEqual(a, b);
    assert.equal(await verifyPassword('s3cret', a), true);
    assert.equal(await verifyPassword('S3cret', a), false);
  });

  it('canonical JSON is independent of key order', () => {
    assert.equal(canonical({ b: 1, a: { d: [1, 2], c: null } }), canonical({ a: { c: null, d: [1, 2] }, b: 1 }));
  });
});
