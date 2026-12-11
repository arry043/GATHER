import { Controller, Get, Param } from '@nestjs/common';
import { LandingPagesService } from './landing-pages.service';

@Controller('public/events/:slug/landing-page')
export class LandingPagesPublicController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Get()
  async getPublicLandingPage(@Param('slug') slug: string) {
    return this.landingPagesService.getPublicLandingPageBySlug(slug);
  }
}
