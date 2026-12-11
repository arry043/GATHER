import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  joinWaitlistSchema,
  submitRegistrationSchema,
  type JoinWaitlistInput,
  type SubmitRegistrationInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RegistrationsService } from './registrations.service';

@Controller('public/events/:slug')
export class RegistrationsPublicController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Post('register')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async register(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(submitRegistrationSchema)) body: SubmitRegistrationInput,
    @Req() req: Request,
  ) {
    const confirmation = await this.registrationsService.registerForPublicEvent(slug, body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    return { confirmation };
  }

  @Post('waitlist')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  async joinWaitlist(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(joinWaitlistSchema)) body: JoinWaitlistInput,
  ) {
    return this.registrationsService.joinWaitlist(slug, body);
  }
}
