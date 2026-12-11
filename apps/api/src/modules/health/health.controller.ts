import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { HealthCheckResponse } from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth(): Promise<HealthCheckResponse> {
    const dbConnected = await this.prisma.checkConnection();

    return {
      status: dbConnected ? 'ok' : 'degraded',
      service: 'gather-api',
      version: '0.1.0',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  async getReadiness(): Promise<HealthCheckResponse> {
    const dbConnected = await this.prisma.checkConnection();
    if (!dbConnected) {
      throw new ServiceUnavailableException('Database connection is not ready');
    }

    return {
      status: 'ok',
      service: 'gather-api',
      version: '0.1.0',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
