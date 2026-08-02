import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;

  const mockPostgresHealth = {
    check: vi.fn(),
  } as any;

  const mockRedisHealth = {
    check: vi.fn(),
  } as any;

  beforeEach(() => {
    controller = new HealthController(mockPostgresHealth, mockRedisHealth);
    vi.clearAllMocks();
  });

  describe('liveness', () => {
    it('should return ok status', () => {
      const result = controller.liveness();

      expect(result.status).toBe('ok');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('version');
    });

    it('should return ISO timestamp', () => {
      const result = controller.liveness();

      expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });

    it('should return version from env or default', () => {
      const result = controller.liveness();

      expect(typeof result.version).toBe('string');
      expect(result.version.length).toBeGreaterThan(0);
    });
  });

  describe('readiness', () => {
    it('should return ready when all checks return ok', async () => {
      mockPostgresHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 5 });
      mockRedisHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 2 });

      const result = await controller.readiness();

      expect(result.status).toBe('ready');
      expect(result.checks?.database?.status).toBe('ok');
      expect(result.checks?.redis?.status).toBe('ok');
    });

    it('should throw ServiceUnavailableException when postgres returns not ok', async () => {
      mockPostgresHealth.check.mockResolvedValue({ status: 'error', message: 'Connection refused' });
      mockRedisHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 2 });

      await expect(controller.readiness()).rejects.toThrow();
    });

    it('should throw ServiceUnavailableException when redis returns not ok', async () => {
      mockPostgresHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 5 });
      mockRedisHealth.check.mockResolvedValue({ status: 'error', message: 'Connection refused' });

      await expect(controller.readiness()).rejects.toThrow();
    });

    it('should throw when postgres check throws', async () => {
      mockPostgresHealth.check.mockRejectedValue(new Error('ETIMEDOUT'));
      mockRedisHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 2 });

      await expect(controller.readiness()).rejects.toThrow();
    });

    it('should return timestamp in response', async () => {
      mockPostgresHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 5 });
      mockRedisHealth.check.mockResolvedValue({ status: 'ok', latencyMs: 2 });

      const result = await controller.readiness();

      expect(result).toHaveProperty('timestamp');
      expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });
  });
});
