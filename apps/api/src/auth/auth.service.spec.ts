import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConflictException, UnauthorizedException, ForbiddenException } from '@nestjs/common';

// Mock bcrypt — factory must be self-contained (vitest hoists vi.mock)
vi.mock('bcrypt', () => ({
  hash: vi.fn().mockResolvedValue('$2b$12$hashedpassword'),
  compare: vi.fn(),
}));

// Import AFTER mock
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    toPublic: vi.fn(),
  } as any;

  const mockSessionsService = {
    create: vi.fn(),
    findByRefreshToken: vi.fn(),
    isFamilyCompromised: vi.fn(),
    revoke: vi.fn(),
    revokeFamily: vi.fn(),
  } as any;

  const mockJwtService = {
    sign: vi.fn().mockReturnValue('mock-access-token'),
    verify: vi.fn(),
  } as any;

  const mockConfigService = {
    get: vi.fn((key: string) => {
      const config: Record<string, unknown> = {
        'bcryptRounds': 12,
        'jwt.refreshExpiresInMs': 7 * 24 * 60 * 60 * 1000,
      };
      return config[key];
    }),
  } as any;

  beforeEach(() => {
    service = new AuthService(
      mockUsersService,
      mockSessionsService,
      mockJwtService,
      mockConfigService,
    );
    vi.clearAllMocks();
    // Default bcrypt.compare to return true
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
    vi.mocked(bcrypt.hash).mockResolvedValue('$2b$12$hashedpassword' as never);
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      password: 'SecurePass123!',
      displayName: 'TestUser',
    };

    it('should register a new user successfully', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue({
        id: 'user-uuid-1',
        email: 'test@example.com',
      });

      const result = await service.register(registerDto);

      expect(result).toEqual({
        userId: 'user-uuid-1',
        message: 'Registration successful. Please check your email to verify your account.',
      });
      expect(mockUsersService.findByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should throw ConflictException if email already exists', async () => {
      mockUsersService.findByEmail.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    const loginDto = { email: 'test@example.com', password: 'SecurePass123!' };

    it('should throw UnauthorizedException if email not found', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      await expect(service.login(loginDto, '127.0.0.1', 'Mozilla/5.0')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password wrong', async () => {
      mockUsersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        passwordHash: 'hash',
        emailVerified: true,
      });
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(service.login(loginDto, '127.0.0.1', 'Mozilla/5.0')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw ForbiddenException if email not verified', async () => {
      mockUsersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        passwordHash: 'hash',
        emailVerified: false,
      });

      await expect(service.login(loginDto, '127.0.0.1', 'Mozilla/5.0')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return access token on valid credentials', async () => {
      mockUsersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        passwordHash: 'hash',
        emailVerified: true,
      });
      mockSessionsService.create.mockResolvedValue({
        refreshToken: 'refresh-token',
      });
      mockUsersService.toPublic.mockReturnValue({ id: 'user-1', email: 'test@example.com' });

      const result = await service.login(loginDto, '127.0.0.1', 'Mozilla/5.0');

      expect(result).toHaveProperty('accessToken');
      expect(mockSessionsService.create).toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should revoke the session', async () => {
      mockSessionsService.findByRefreshToken.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
      });

      await service.logout('user-1', 'refresh-token');

      expect(mockSessionsService.revoke).toHaveBeenCalledWith('session-1', 'USER_LOGOUT');
    });

    it('should not revoke session belonging to another user', async () => {
      mockSessionsService.findByRefreshToken.mockResolvedValue({
        id: 'session-1',
        userId: 'other-user',
      });

      await service.logout('user-1', 'refresh-token');

      expect(mockSessionsService.revoke).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('should issue new tokens on valid refresh', async () => {
      mockSessionsService.findByRefreshToken.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 100000),
      });
      mockSessionsService.isFamilyCompromised.mockResolvedValue(false);
      mockUsersService.findById.mockResolvedValue({ id: 'user-1' });
      mockSessionsService.create.mockResolvedValue({
        refreshToken: 'new-refresh',
      });

      const result = await service.refresh('old-refresh-token', 'Mozilla/5.0');

      expect(result).toHaveProperty('accessToken');
    });

    it('should revoke all sessions if family compromised', async () => {
      mockSessionsService.findByRefreshToken.mockResolvedValue({
        id: 'session-1',
        userId: 'user-1',
        familyId: 'family-1',
        expiresAt: new Date(Date.now() + 100000),
      });
      mockSessionsService.isFamilyCompromised.mockResolvedValue(true);

      await expect(service.refresh('old-refresh-token', 'Mozilla/5.0')).rejects.toThrow();
      expect(mockSessionsService.revokeFamily).toHaveBeenCalledWith('family-1', 'TOKEN_REUSE');
    });
  });
});
