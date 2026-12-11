import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  cancelEventSchema,
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
  type CancelEventInput,
  type CreateEventInput,
  type ListEventsQuery,
  type UpdateEventInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth, OrgRoles } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard, OrgRolesGuard } from '../auth/org.guard';
import { EventsService } from './events.service';

@Controller('events')
@UseGuards(SessionAuthGuard, OrgMemberGuard, OrgRolesGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async create(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(createEventSchema)) body: CreateEventInput,
  ) {
    const event = await this.eventsService.create(auth.activeOrganizationId!, body);
    return { event };
  }

  @Get()
  async list(
    @CurrentAuth() auth: AuthContext,
    @Query(new ZodValidationPipe(listEventsQuerySchema)) query: ListEventsQuery,
  ) {
    return this.eventsService.list(auth.activeOrganizationId!, query);
  }

  @Get(':eventId')
  async getById(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.getById(auth.activeOrganizationId!, eventId);
    return { event };
  }

  @Patch(':eventId')
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async update(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(updateEventSchema)) body: UpdateEventInput,
  ) {
    const event = await this.eventsService.update(auth.activeOrganizationId!, eventId, body);
    return { event };
  }

  @Delete(':eventId')
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async remove(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    return this.eventsService.remove(auth.activeOrganizationId!, eventId);
  }

  @Post(':eventId/publish')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async publish(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.publish(auth.activeOrganizationId!, eventId);
    return { event };
  }

  @Post(':eventId/unpublish')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async unpublish(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.unpublish(auth.activeOrganizationId!, eventId);
    return { event };
  }

  @Post(':eventId/cancel')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async cancel(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(cancelEventSchema)) body: CancelEventInput,
  ) {
    const event = await this.eventsService.cancel(auth.activeOrganizationId!, eventId, body);
    return { event };
  }

  @Post(':eventId/cover')
  @UseInterceptors(FileInterceptor('file'))
  async uploadCover(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    const event = await this.eventsService.uploadCover(auth.activeOrganizationId!, eventId, file);
    return { event };
  }

  @Post(':eventId/media')
  @UseInterceptors(FileInterceptor('file'))
  async addMedia(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('caption') caption?: string,
  ) {
    const event = await this.eventsService.addMedia(
      auth.activeOrganizationId!,
      eventId,
      file,
      caption,
    );
    return { event };
  }

  @Delete(':eventId/media/:mediaId')
  async removeMedia(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ) {
    const event = await this.eventsService.removeMedia(
      auth.activeOrganizationId!,
      eventId,
      mediaId,
    );
    return { event };
  }

  @Post(':eventId/complete')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async complete(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.complete(auth.activeOrganizationId!, eventId);
    return { event };
  }

  @Post(':eventId/archive')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async archive(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.archive(auth.activeOrganizationId!, eventId);
    return { event };
  }

  @Post(':eventId/close-registrations')
  @HttpCode(HttpStatus.OK)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async closeRegistrations(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.closeRegistrations(
      auth.activeOrganizationId!,
      eventId,
    );
    return { event };
  }

  @Post(':eventId/duplicate')
  @HttpCode(HttpStatus.CREATED)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'EVENT_MANAGER', 'ORGANIZATION_MEMBER')
  async duplicate(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const event = await this.eventsService.duplicate(auth.activeOrganizationId!, eventId);
    return { event };
  }
}
