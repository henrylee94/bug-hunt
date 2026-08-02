import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'node:crypto';
import { UsersService } from '../users/users.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './strategies/jwt.strategy.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<{ userId: string; message: string }> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const rounds = this.config.get<number>('bcryptRounds') ?? 12;
    const passwordHash = await bcrypt.hash(dto.password, rounds);

    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      displayName: dto.displayName,
    });

    return {
      userId: user.id,
      message: 'Registration successful. Please check your email to verify your account.',
    };
  }

  async login(
    dto: LoginDto,
    _ip: string,
    userAgent: string,
  ): Promise<{ accessToken: string; user: ReturnType<UsersService['toPublic']> }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.emailVerified) {
      throw new ForbiddenException('Email not verified. Please check your inbox.');
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    const familyId = crypto.randomUUID();

    await this.sessionsService.create({
      userId: user.id,
      refreshToken,
      familyId,
      deviceLabel: this.parseDeviceLabel(userAgent),
      userAgentSummary: userAgent.slice(0, 255),
      expiresAt: new Date(Date.now() + (this.config.get<number>('jwt.refreshExpiresInMs') ?? 7 * 24 * 60 * 60 * 1000)),
    });

    return {
      accessToken,
      user: this.usersService.toPublic(user),
    };
  }

  async refresh(
    refreshToken: string,
    userAgent: string,
  ): Promise<{ accessToken: string }> {
    const session = await this.sessionsService.findByRefreshToken(refreshToken);

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: if family is compromised, revoke entire family
    const compromised = await this.sessionsService.isFamilyCompromised(
      session.familyId,
      session.id,
    );
    if (compromised) {
      await this.sessionsService.revokeFamily(session.familyId, 'TOKEN_REUSE');
      throw new UnauthorizedException('Token reuse detected. All sessions revoked.');
    }

    const user = await this.usersService.findById(session.userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Revoke current session (rotation)
    await this.sessionsService.revoke(session.id, 'ROTATED');

    // Issue new tokens
    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken();

    await this.sessionsService.create({
      userId: user.id,
      refreshToken: newRefreshToken,
      familyId: session.familyId, // same family for reuse detection
      deviceLabel: this.parseDeviceLabel(userAgent),
      userAgentSummary: userAgent.slice(0, 255),
      expiresAt: new Date(Date.now() + (this.config.get<number>('jwt.refreshExpiresInMs') ?? 7 * 24 * 60 * 60 * 1000)),
    });

    return { accessToken: newAccessToken };
  }

  async logout(userId: string, refreshToken: string): Promise<void> {
    const session = await this.sessionsService.findByRefreshToken(refreshToken);
    if (session && session.userId === userId) {
      await this.sessionsService.revoke(session.id, 'USER_LOGOUT');
    }
  }

  private generateAccessToken(user: { id: string; email: string; role: string }): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role as JwtPayload['role'],
    };
    return this.jwtService.sign(payload);
  }

  private generateRefreshToken(): string {
    return crypto.randomBytes(40).toString('hex');
  }

  private parseDeviceLabel(userAgent: string): string {
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Unknown';
  }
}
