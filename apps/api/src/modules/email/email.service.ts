import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ApiEnv } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';

export interface SendEmailOptions {
  to: string;
  subject: string;
  template: 'VERIFY_EMAIL' | 'PASSWORD_RESET' | 'REGISTRATION_CONFIRMATION';
  html: string;
  text: string;
  metadata?: Record<string, string>;
}

@Injectable()
export class EmailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private workerTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<ApiEnv, true>,
  ) {}

  onModuleInit(): void {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    if (nodeEnv === 'test') {
      return;
    }
    this.workerTimer = setInterval(() => {
      void this.processPendingOutbox(20).catch((err) => {
        this.logger.error(
          `Outbox worker cycle failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
        );
      });
    }, 60_000);
    this.workerTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.workerTimer) {
      clearInterval(this.workerTimer);
      this.workerTimer = null;
    }
  }

  async processPendingOutbox(limit = 20): Promise<number> {
    const now = new Date();
    const dueRecords = await this.prisma.emailOutbox.findMany({
      where: {
        status: { in: ['PENDING', 'FAILED'] },
        retryCount: { lt: 5 },
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
      select: { id: true },
    });

    for (const row of dueRecords) {
      await this.dispatchOutboxById(row.id);
    }
    return dueRecords.length;
  }

  async sendEmail(options: SendEmailOptions): Promise<void> {
    const resendApiKey = this.configService.get('RESEND_API_KEY', { infer: true });
    const emailFrom = this.configService.get('EMAIL_FROM', { infer: true });
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });

    const outbox = await this.prisma.emailOutbox.create({
      data: {
        toEmail: options.to,
        subject: options.subject,
        template: options.template,
        payload: {
          text: options.text,
          ...(options.metadata ?? {}),
        },
        status: 'PENDING',
        provider: resendApiKey ? 'RESEND' : 'DEV_OUTBOX',
      },
    });

    if (!resendApiKey) {
      if (nodeEnv === 'production') {
        this.logger.warn(`RESEND_API_KEY missing; email ${outbox.id} queued in outbox only.`);
        return;
      }
      await this.prisma.emailOutbox.update({
        where: { id: outbox.id },
        data: { status: 'SENT_DEV', sentAt: new Date() },
      });
      this.logger.log(
        `[DEV EMAIL] To=${options.to} Subject="${options.subject}" OutboxId=${outbox.id}`,
      );
      return;
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Resend HTTP ${response.status}: ${body}`);
      }

      await this.prisma.emailOutbox.update({
        where: { id: outbox.id },
        data: { status: 'SENT', sentAt: new Date() },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown email error';
      const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000);
      await this.prisma.emailOutbox.update({
        where: { id: outbox.id },
        data: {
          status: 'FAILED',
          errorMessage: message,
          retryCount: { increment: 1 },
          nextRetryAt,
        },
      });
      this.logger.error(`Failed to send email ${outbox.id}: ${message}`);
    }
  }

  async dispatchOutboxById(outboxId: string): Promise<void> {
    const record = await this.prisma.emailOutbox.findUnique({ where: { id: outboxId } });
    if (!record || record.status === 'SENT' || record.status === 'SENT_DEV') {
      return;
    }

    const resendApiKey = this.configService.get('RESEND_API_KEY', { infer: true });
    const emailFrom = this.configService.get('EMAIL_FROM', { infer: true });
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    const payload = (record.payload ?? {}) as { html?: string; text?: string };

    if (!resendApiKey) {
      if (nodeEnv === 'production') {
        this.logger.warn(`RESEND_API_KEY missing; outbox ${record.id} remains PENDING.`);
        return;
      }
      await this.prisma.emailOutbox.update({
        where: { id: record.id },
        data: { status: 'SENT_DEV', sentAt: new Date() },
      });
      this.logger.log(
        `[DEV EMAIL] To=${record.toEmail} Subject="${record.subject}" OutboxId=${record.id}`,
      );
      return;
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [record.toEmail],
          subject: record.subject,
          html: payload.html ?? `<p>${payload.text ?? ''}</p>`,
          text: payload.text ?? '',
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Resend HTTP ${response.status}: ${body}`);
      }
      await this.prisma.emailOutbox.update({
        where: { id: record.id },
        data: { status: 'SENT', sentAt: new Date(), errorMessage: null },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown email error';
      const nextRetryAt = new Date(Date.now() + Math.pow(2, record.retryCount + 1) * 60_000);
      await this.prisma.emailOutbox.update({
        where: { id: record.id },
        data: {
          status: 'FAILED',
          errorMessage: message,
          retryCount: { increment: 1 },
          nextRetryAt,
        },
      });
      this.logger.error(`Outbox delivery failed for ${record.id}: ${message}`);
    }
  }

  async sendVerificationEmail(to: string, fullName: string, verifyUrl: string): Promise<void> {
    await this.sendEmail({
      to,
      subject: 'Verify your GATHER email address',
      template: 'VERIFY_EMAIL',
      html: `<p>Hello ${fullName},</p><p>Verify your email address by visiting: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
      text: `Hello ${fullName},\n\nVerify your GATHER email address: ${verifyUrl}\n\nThis link expires in 24 hours.`,
      metadata: { verifyUrl },
    });
  }

  async sendPasswordResetEmail(to: string, fullName: string, resetUrl: string): Promise<void> {
    await this.sendEmail({
      to,
      subject: 'Reset your GATHER password',
      template: 'PASSWORD_RESET',
      html: `<p>Hello ${fullName},</p><p>Reset your password by visiting: <a href="${resetUrl}">${resetUrl}</a></p>`,
      text: `Hello ${fullName},\n\nReset your GATHER password: ${resetUrl}\n\nThis link expires in 1 hour.`,
      metadata: { resetUrl },
    });
  }
}
