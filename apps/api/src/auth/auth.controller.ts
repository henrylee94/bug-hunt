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
    @Res({ passthrough: true }) _res: Response,
  ): Promise<ApiEnvelope<AuthLoginResponse>> {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const userAgent = req.headers['user-agent'] ?? '';
    const result = await this.authService.login(dto, ip, userAgent);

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
    @CurrentUser() _user: JwtUser,
  ): Promise<{ data: { accessToken: string } }> {
    // In production, refresh token comes from HttpOnly cookie
    const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
    const userAgent = req.headers['user-agent'] ?? '';
    const result = await this.authService.refresh(refreshToken, userAgent);
    return { data: result };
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

    res.clearCookie('refresh_token');
    return { data: { message: 'Logged out' } };
  }
}
