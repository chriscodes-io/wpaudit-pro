import assert from 'node:assert/strict';
import type { LookupAddress } from 'node:dns';
import dns from 'node:dns/promises';
import { afterEach, describe, it } from 'node:test';
import { assertPublicUrl, safeFetch } from './urls.ts';

const originalLookup = dns.lookup;

function familyFor(address: string): 4 | 6 {
  return address.includes(':') ? 6 : 4;
}

function stubLookup(sequence: string[]) {
  let calls = 0;
  (dns as { lookup: typeof dns.lookup }).lookup = (async () => {
    const address = sequence[Math.min(calls, sequence.length - 1)];
    calls += 1;
    return [{ address, family: familyFor(address) }] satisfies LookupAddress[];
  }) as typeof dns.lookup;
}

afterEach(() => {
  (dns as { lookup: typeof dns.lookup }).lookup = originalLookup;
});

describe('assertPublicUrl', () => {
  it('rejects numeric loopback URL forms after URL normalization', async () => {
    for (const url of ['http://2130706433', 'http://0177.0.0.1', 'http://0x7f000001']) {
      await assert.rejects(() => assertPublicUrl(url), /Private IP addresses are not allowed/);
    }
  });
});

describe('safeFetch', () => {
  it('rejects DNS rebinding to a private address at connect time', async () => {
    stubLookup(['93.184.216.34', '93.184.216.34', '127.0.0.1']);

    await assert.rejects(() => safeFetch('http://rebind.example'), /private or blocked address/);
  });
});
