import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import type { ApiEnv } from './config/env.validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();

  const configService = app.get(ConfigService<ApiEnv, true>);
  const port = configService.get('PORT', { infer: true });
  const apiPrefix = configService.get('API_PREFIX', { infer: true });
  const appUrlRaw = configService.get('APP_URL', { infer: true });
  const trustProxy = configService.get('TRUST_PROXY', { infer: true });
  const httpLogger = new Logger('HTTP');

  if (trustProxy > 0) {
    app.set('trust proxy', trustProxy);
  }

  const allowedOrigins = appUrlRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cookieParser());
  app.use((req: Request, res: Response, next: NextFunction) => {
    const incomingId = req.get('x-request-id');
    const requestId =
      incomingId && incomingId.length <= 128 ? incomingId : randomUUID();
    const start = Date.now();

    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');

    res.on('finish', () => {
      httpLogger.log(
        JSON.stringify({
          requestId,
          method: req.method,
          path: req.originalUrl.split('?')[0],
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        }),
      );
    });

    next();
  });

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.setGlobalPrefix(apiPrefix.replace(/^\//, ''));
  app.enableCors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
  });

  await app.listen(port, '0.0.0.0');
  Logger.log(`GATHER API listening on http://0.0.0.0:${port}${apiPrefix}`, 'Bootstrap');
}

void bootstrap();
