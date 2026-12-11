import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { ApiEnv } from '../../config/env.validation';

export interface UploadedAsset {
  url: string;
  publicId: string;
  mimeType: string;
  sizeBytes: number;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(private readonly configService: ConfigService<ApiEnv, true>) {}

  validateImageFile(file: Express.Multer.File | undefined): Express.Multer.File {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Image file is required');
    }

    if (file.size > MAX_IMAGE_BYTES || file.buffer.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Image file size must not exceed 5 MB');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed');
    }

    if (!this.hasValidImageSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('File content does not match the declared image format');
    }

    return file;
  }

  private hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
    if (mimeType === 'image/jpeg') {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }
    if (mimeType === 'image/webp') {
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    if (mimeType === 'application/pdf') {
      return buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF';
    }
    return false;
  }

  validateAttachmentFile(file: Express.Multer.File | undefined): Express.Multer.File {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Attachment file is required');
    }
    if (file.size > MAX_IMAGE_BYTES || file.buffer.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Attachment size must not exceed 5 MB');
    }
    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only PDF, JPEG, PNG, and WebP files are allowed');
    }
    if (!this.hasValidImageSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('File content does not match the declared file type');
    }
    return file;
  }

  private getExtension(mimeType: string): string {
    switch (mimeType) {
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      case 'application/pdf':
        return 'pdf';
      default:
        return 'bin';
    }
  }

  async uploadRegistrationAttachment(
    file: Express.Multer.File | undefined,
  ): Promise<UploadedAsset> {
    const validated = this.validateAttachmentFile(file);
    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME', { infer: true });
    const apiKey = this.configService.get('CLOUDINARY_API_KEY', { infer: true });
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET', { infer: true });

    if (cloudName && apiKey && apiSecret) {
      return this.uploadToCloudinary(validated, 'registrations', cloudName, apiKey, apiSecret);
    }
    return this.saveLocally(validated, 'registrations');
  }

  async uploadImage(
    file: Express.Multer.File | undefined,
    folder: 'organizations' | 'events',
  ): Promise<UploadedAsset> {
    const validated = this.validateImageFile(file);

    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME', { infer: true });
    const apiKey = this.configService.get('CLOUDINARY_API_KEY', { infer: true });
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET', { infer: true });

    if (cloudName && apiKey && apiSecret) {
      return this.uploadToCloudinary(validated, folder, cloudName, apiKey, apiSecret);
    }

    return this.saveLocally(validated, folder);
  }

  private async uploadToCloudinary(
    file: Express.Multer.File,
    folder: string,
    cloudName: string,
    apiKey: string,
    apiSecret: string,
  ): Promise<UploadedAsset> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const fullFolder = `gather/${folder}`;
    const signatureBase = `folder=${fullFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash('sha1').update(signatureBase).digest('hex');

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
    formData.append('file', blob, file.originalname || 'upload');
    formData.append('api_key', apiKey);
    formData.append('timestamp', timestamp);
    formData.append('folder', fullFolder);
    formData.append('signature', signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Cloudinary upload failed: ${errorText}`);
      throw new BadRequestException('Failed to upload image to storage provider');
    }

    const data = (await response.json()) as { secure_url: string; public_id: string };
    return {
      url: data.secure_url,
      publicId: data.public_id,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  private async saveLocally(
    file: Express.Multer.File,
    folder: 'organizations' | 'events' | 'registrations',
  ): Promise<UploadedAsset> {
    const uploadRoot = resolve(
      process.cwd(),
      this.configService.get('UPLOAD_DIR', { infer: true }),
    );
    const targetDir = join(uploadRoot, folder);
    await mkdir(targetDir, { recursive: true });

    const ext = this.getExtension(file.mimetype);
    const filename = `${randomUUID()}.${ext}`;
    const fullPath = join(targetDir, filename);
    await writeFile(fullPath, file.buffer);

    const apiPrefix = this.configService.get('API_PREFIX', { infer: true });
    const port = this.configService.get('PORT', { infer: true });

    return {
      url: `http://localhost:${port}${apiPrefix}/media/${folder}/${filename}`,
      publicId: `${folder}/${filename}`,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  async deleteImage(publicId: string | null | undefined): Promise<void> {
    if (!publicId) return;

    const cloudName = this.configService.get('CLOUDINARY_CLOUD_NAME', { infer: true });
    const apiKey = this.configService.get('CLOUDINARY_API_KEY', { infer: true });
    const apiSecret = this.configService.get('CLOUDINARY_API_SECRET', { infer: true });

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const signatureBase = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = createHash('sha1').update(signatureBase).digest('hex');

      const formData = new FormData();
      formData.append('public_id', publicId);
      formData.append('api_key', apiKey);
      formData.append('timestamp', timestamp);
      formData.append('signature', signature);

      await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
        method: 'POST',
        body: formData,
      }).catch((err) => {
        this.logger.warn(`Cloudinary delete warning for ${publicId}: ${String(err)}`);
      });
      return;
    }

    if (!/^(organizations|events)\/[a-f0-9-]+\.(jpg|png|webp)$/.test(publicId)) {
      return;
    }
    const uploadRoot = resolve(
      process.cwd(),
      this.configService.get('UPLOAD_DIR', { infer: true }),
    );
    const fullPath = join(uploadRoot, publicId);
    await unlink(fullPath).catch(() => undefined);
  }
}
