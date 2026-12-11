import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  switchOrganizationSchema,
  verifyEmailSchema,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyEmailInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { ApiEnv } from '../../config/env.validation';
import { CurrentAuth } from './auth.decorator';
import { SessionAuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME, type AuthContext } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<ApiEnv, true>,
  ) {}

  private getCookieOptions(expiresAt?: Date) {
    const isProd = this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const sameSite = this.configService.get('COOKIE_SAME_SITE', { infer: true });
    const domain = this.configService.get('COOKIE_DOMAIN', { infer: true })?.trim() || undefined;
    const secure = isProd || sameSite === 'none';

    return {
      sameSite,
      secure,
      domain,
      path: '/',
      ...(expiresAt ? { expires: expiresAt } : {}),
    } as const;
  }

  private setAuthCookies(
    res: Response,
    sessionToken: string,
    csrfToken: string,
    expiresAt: Date,
  ): void {
    const opts = this.getCookieOptions(expiresAt);

    res.cookie(SESSION_COOKIE_NAME, sessionToken, {
      ...opts,
      httpOnly: true,
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      ...opts,
      httpOnly: false,
    });
  }

  private clearAuthCookies(res: Response): void {
    const opts = this.getCookieOptions();
    res.clearCookie(SESSION_COOKIE_NAME, opts);
    res.clearCookie(CSRF_COOKIE_NAME, opts);
  }

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    this.setAuthCookies(res, result.sessionToken, result.csrfToken, result.expiresAt);
    return { user: result.user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    this.setAuthCookies(res, result.sessionToken, result.csrfToken, result.expiresAt);
    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  async logout(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout(auth.sessionId);
    this.clearAuthCookies(res);
    return { loggedOut: true };
  }

  @Get('me')
  @UseGuards(SessionAuthGuard)
  getMe(@CurrentAuth() auth: AuthContext) {
    return { user: auth.user };
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async verifyEmail(@Body(new ZodValidationPipe(verifyEmailSchema)) body: VerifyEmailInput) {
    return this.authService.verifyEmail(body);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async resendVerification(@CurrentAuth() auth: AuthContext) {
    return this.authService.resendVerification(auth.user.id);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ) {
    return this.authService.forgotPassword(body);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async resetPassword(@Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput) {
    return this.authService.resetPassword(body);
  }

  @Post('switch-organization')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  async switchOrganization(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(switchOrganizationSchema)) body: { organizationId: string },
  ) {
    const user = await this.authService.switchOrganization(
      auth.sessionId,
      auth.user.id,
      body.organizationId,
    );
    return { user };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changePassword(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordInput,
  ) {
    return this.authService.changePassword(auth.user.id, auth.sessionId, body);
  }
}
