import { describe, it, expect } from 'vitest';
import { createMockDate, generateRandomId, sleep } from '../src/index';

describe('test-kit', () => {
  it('createMockDate returns a Date', () => {
    const date = createMockDate('2026-08-02T00:00:00Z');
    expect(date).toBeInstanceOf(Date);
    expect(date.toISOString()).toBe('2026-08-02T00:00:00.000Z');
  });

  it('generateRandomId returns a string', () => {
    const id = generateRandomId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('sleep resolves after delay', async () => {
    const start = Date.now();
    await sleep(10);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(5);
  });
});
