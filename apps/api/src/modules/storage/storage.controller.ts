import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ApiEnv } from '../../config/env.validation';

@Controller('media')
export class StorageController {
  constructor(private readonly configService: ConfigService<ApiEnv, true>) {}

  @Get(':folder/:filename')
  getLocalMedia(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ): void {
    if (folder !== 'organizations' && folder !== 'events' && folder !== 'registrations') {
      throw new BadRequestException('Invalid media folder');
    }
    if (!/^[a-f0-9-]+\.(jpg|png|webp|pdf)$/.test(filename)) {
      throw new BadRequestException('Invalid media filename');
    }

    const uploadRoot = resolve(
      process.cwd(),
      this.configService.get('UPLOAD_DIR', { infer: true }),
    );
    const filePath = join(uploadRoot, folder, filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException('Media file not found');
    }

    res.sendFile(filePath);
  }
}
