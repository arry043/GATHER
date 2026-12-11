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
  createFormFieldSchema,
  reorderFormFieldsSchema,
  updateFormFieldSchema,
  updateFormSchema,
  type CreateFormFieldInput,
  type ReorderFormFieldsInput,
  type UpdateFormFieldInput,
  type UpdateFormInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { FormBuilderService } from './form-builder.service';

@Controller('events/:eventId/form')
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class FormBuilderController {
  constructor(private readonly formBuilderService: FormBuilderService) {}

  @Get()
  async getForm(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const form = await this.formBuilderService.getOrCreate(auth.activeOrganizationId!, eventId);
    return { form };
  }

  @Put()
  async updateForm(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(updateFormSchema)) body: UpdateFormInput,
  ) {
    const form = await this.formBuilderService.updateForm(
      auth.activeOrganizationId!,
      eventId,
      body,
    );
    return { form };
  }

  @Post('fields')
  async addField(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(createFormFieldSchema)) body: CreateFormFieldInput,
  ) {
    const form = await this.formBuilderService.addField(auth.activeOrganizationId!, eventId, body);
    return { form };
  }

  @Patch('fields/reorder')
  async reorderFields(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(reorderFormFieldsSchema)) body: ReorderFormFieldsInput,
  ) {
    const form = await this.formBuilderService.reorderFields(
      auth.activeOrganizationId!,
      eventId,
      body,
    );
    return { form };
  }

  @Patch('fields/:fieldId')
  async updateField(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('fieldId', new ParseUUIDPipe()) fieldId: string,
    @Body(new ZodValidationPipe(updateFormFieldSchema)) body: UpdateFormFieldInput,
  ) {
    const form = await this.formBuilderService.updateField(
      auth.activeOrganizationId!,
      eventId,
      fieldId,
      body,
    );
    return { form };
  }

  @Post('fields/:fieldId/duplicate')
  async duplicateField(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('fieldId', new ParseUUIDPipe()) fieldId: string,
  ) {
    const form = await this.formBuilderService.duplicateField(
      auth.activeOrganizationId!,
      eventId,
      fieldId,
    );
    return { form };
  }

  @Delete('fields/:fieldId')
  async deleteField(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('fieldId', new ParseUUIDPipe()) fieldId: string,
  ) {
    const form = await this.formBuilderService.deleteField(
      auth.activeOrganizationId!,
      eventId,
      fieldId,
    );
    return { form };
  }
}
