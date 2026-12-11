import { Controller, Get, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { FormBuilderService } from './form-builder.service';

@Controller('public/events/:slug')
export class FormBuilderPublicController {
  constructor(private readonly formBuilderService: FormBuilderService) {}

  @Get('form')
  async getPublicForm(@Param('slug') slug: string) {
    const form = await this.formBuilderService.getPublicFormBySlug(slug);
    return { form };
  }

  @Post('uploads')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file'))
  async uploadAttachment(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.formBuilderService.uploadPublicAttachment(slug, file);
  }
}
