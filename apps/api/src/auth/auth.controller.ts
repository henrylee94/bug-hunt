import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { JwtUser } from './strategies/jwt.strategy.js';
import type {
  ApiResponse as ApiEnvelope,
  AuthLoginResponse,
  AuthRegisterResponse,
} from '@bug-hunt/contracts';

/** Cookie options for refresh token */
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env['NODE_ENV'] === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/api/v1/auth', // Only sent to auth endpoints
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Register a new user' })
  async register(
    @Body() dto: RegisterDto,
  ): Promise<ApiEnvelope<AuthRegisterResponse>> {
    const result = await this.authService.register(dto);
    return { data: result };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiEnvelope<AuthLoginResponse>> {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const userAgent = req.headers['user-agent'] ?? '';
    const result = await this.authService.login(dto, ip, userAgent);

    // Set refresh token as HttpOnly cookie
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS);

    return {
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    };
  }

  @Post('refresh')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() _user: JwtUser,
  ): Promise<{ data: { accessToken: string } }> {
    const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
    const userAgent = req.headers['user-agent'] ?? '';
    const result = await this.authService.refresh(refreshToken, userAgent);

    // Set new refresh token cookie (rotation)
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS);

    return { data: { accessToken: result.accessToken } };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and revoke session' })
  async logout(
    @CurrentUser() user: JwtUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ data: { message: string } }> {
    const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
    await this.authService.logout(user.id, refreshToken);

    // Clear refresh token cookie
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
    });

    return { data: { message: 'Logged out' } };
  }
}
