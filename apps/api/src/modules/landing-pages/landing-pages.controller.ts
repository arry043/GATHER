import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  createSectionSchema,
  reorderSectionsSchema,
  updateLandingPageSchema,
  updateSectionSchema,
  type CreateSectionInput,
  type ReorderSectionsInput,
  type UpdateLandingPageInput,
  type UpdateSectionInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { LandingPagesService } from './landing-pages.service';

@Controller('events/:eventId/landing-page')
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class LandingPagesController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Get()
  async getLandingPage(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const landingPage = await this.landingPagesService.getOrCreate(
      auth.activeOrganizationId!,
      eventId,
    );
    return { landingPage };
  }

  @Put()
  async updateLandingPage(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(updateLandingPageSchema)) body: UpdateLandingPageInput,
  ) {
    const landingPage = await this.landingPagesService.updateLandingPage(
      auth.activeOrganizationId!,
      eventId,
      body,
    );
    return { landingPage };
  }

  @Post('sections')
  async addSection(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(createSectionSchema)) body: CreateSectionInput,
  ) {
    const landingPage = await this.landingPagesService.addSection(
      auth.activeOrganizationId!,
      eventId,
      body,
    );
    return { landingPage };
  }

  @Patch('sections/reorder')
  async reorderSections(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(reorderSectionsSchema)) body: ReorderSectionsInput,
  ) {
    const landingPage = await this.landingPagesService.reorderSections(
      auth.activeOrganizationId!,
      eventId,
      body,
    );
    return { landingPage };
  }

  @Patch('sections/:sectionId')
  async updateSection(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('sectionId', new ParseUUIDPipe()) sectionId: string,
    @Body(new ZodValidationPipe(updateSectionSchema)) body: UpdateSectionInput,
  ) {
    const landingPage = await this.landingPagesService.updateSection(
      auth.activeOrganizationId!,
      eventId,
      sectionId,
      body,
    );
    return { landingPage };
  }

  @Post('sections/:sectionId/duplicate')
  async duplicateSection(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('sectionId', new ParseUUIDPipe()) sectionId: string,
  ) {
    const landingPage = await this.landingPagesService.duplicateSection(
      auth.activeOrganizationId!,
      eventId,
      sectionId,
    );
    return { landingPage };
  }

  @Delete('sections/:sectionId')
  async deleteSection(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('sectionId', new ParseUUIDPipe()) sectionId: string,
  ) {
    const landingPage = await this.landingPagesService.deleteSection(
      auth.activeOrganizationId!,
      eventId,
      sectionId,
    );
    return { landingPage };
  }
}
