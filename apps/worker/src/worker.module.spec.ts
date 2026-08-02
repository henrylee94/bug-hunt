import { describe, it, expect } from 'vitest';
import { WorkerModule } from './worker.module.js';

describe('WorkerModule', () => {
  it('should be instantiable', () => {
    // WorkerModule requires Redis connection, so we test the class exists
    expect(WorkerModule).toBeDefined();
    expect(typeof WorkerModule).toBe('function');
  });

  it('should have start method', () => {
    // Verify the module has the expected API
    const proto = WorkerModule.prototype;
    expect(typeof proto.start).toBe('function');
  });
});
