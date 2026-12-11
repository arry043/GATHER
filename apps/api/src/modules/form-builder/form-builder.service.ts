import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  CHOICE_FIELD_TYPES,
  FIELD_REGISTRY,
  type CreateFormFieldInput,
  type FieldValidationRules,
  type RegistrationFieldDto,
  type RegistrationFormDto,
  type ReorderFormFieldsInput,
  type UpdateFormFieldInput,
  type UpdateFormInput,
} from '@gather/shared';
import { slugify } from '../../common/crypto/crypto.util';
import { PrismaService } from '../../database/prisma.service';
import { EventsService } from '../events/events.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class FormBuilderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
    private readonly storageService: StorageService,
  ) {}

  private serializeField(
    field: Prisma.RegistrationFieldGetPayload<{
      include: { options: true };
    }>,
  ): RegistrationFieldDto {
    return {
      id: field.id,
      formId: field.formId,
      type: field.type,
      label: field.label,
      description: field.description,
      placeholder: field.placeholder,
      required: field.required,
      visible: field.visible,
      defaultValue: field.defaultValue,
      position: field.position,
      validationRules: field.validationRules as FieldValidationRules,
      options: field.options
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((o) => ({
          id: o.id,
          label: o.label,
          value: o.value,
          position: o.position,
        })),
      createdAt: field.createdAt.toISOString(),
      updatedAt: field.updatedAt.toISOString(),
    };
  }

  private serializeForm(
    form: Prisma.RegistrationFormGetPayload<{
      include: { fields: { include: { options: true } } };
    }>,
  ): RegistrationFormDto {
    return {
      id: form.id,
      eventId: form.eventId,
      organizationId: form.organizationId,
      title: form.title,
      description: form.description,
      fields: form.fields
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((f) => this.serializeField(f)),
      createdAt: form.createdAt.toISOString(),
      updatedAt: form.updatedAt.toISOString(),
    };
  }

  private async verifyOrgEvent(organizationId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
      select: { id: true, title: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  private buildOptionRows(
    options: Array<{ label: string; value?: string }> | undefined,
    fallbackLabels?: string[],
  ) {
    const source =
      options && options.length > 0
        ? options
        : (fallbackLabels ?? []).map((label) => ({ label, value: slugify(label) || label }));

    return source.map((opt, idx) => ({
      label: opt.label,
      value: opt.value?.trim() || slugify(opt.label) || `option_${idx + 1}`,
      position: idx,
    }));
  }

  async getOrCreate(organizationId: string, eventId: string): Promise<RegistrationFormDto> {
    await this.verifyOrgEvent(organizationId, eventId);

    const existing = await this.prisma.registrationForm.findUnique({
      where: { eventId },
      include: {
        fields: {
          orderBy: { position: 'asc' },
          include: { options: { orderBy: { position: 'asc' } } },
        },
      },
    });

    if (existing) {
      return this.serializeForm(existing);
    }

    const created = await this.prisma.registrationForm.create({
      data: {
        eventId,
        organizationId,
        title: 'Attendee registration',
        description: 'Fields marked with * are required.',
        fields: {
          create: [
            {
              type: 'SHORT_TEXT',
              label: 'Full Name',
              placeholder: 'Maya Lin',
              required: true,
              visible: true,
              position: 0,
              validationRules: { minLength: 2, maxLength: 120 },
            },
            {
              type: 'EMAIL',
              label: 'Email Address',
              placeholder: 'maya.lin@example.org',
              required: true,
              visible: true,
              position: 1,
              validationRules: {},
            },
          ],
        },
      },
      include: {
        fields: {
          orderBy: { position: 'asc' },
          include: { options: { orderBy: { position: 'asc' } } },
        },
      },
    });

    return this.serializeForm(created);
  }

  async updateForm(
    organizationId: string,
    eventId: string,
    input: UpdateFormInput,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    await this.prisma.registrationForm.update({
      where: { id: form.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      },
    });
    return this.getOrCreate(organizationId, eventId);
  }

  async addField(
    organizationId: string,
    eventId: string,
    input: CreateFormFieldInput,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    const def = FIELD_REGISTRY[input.type];
    const supportsOptions = CHOICE_FIELD_TYPES.has(input.type);

    const optionsData = supportsOptions
      ? this.buildOptionRows(input.options, def.defaultConfig.defaultOptions)
      : [];

    await this.prisma.registrationField.create({
      data: {
        formId: form.id,
        type: input.type,
        label: input.label ?? def.defaultConfig.label,
        description:
          input.description !== undefined ? input.description : def.defaultConfig.description,
        placeholder:
          input.placeholder !== undefined ? input.placeholder : def.defaultConfig.placeholder,
        required: input.required ?? def.defaultConfig.required,
        visible: input.visible ?? true,
        defaultValue: input.defaultValue ?? null,
        position: form.fields.length,
        validationRules: (input.validationRules ??
          def.defaultConfig.validationRules) as Prisma.InputJsonValue,
        ...(optionsData.length > 0 ? { options: { create: optionsData } } : {}),
      },
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async updateField(
    organizationId: string,
    eventId: string,
    fieldId: string,
    input: UpdateFormFieldInput,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    const existing = form.fields.find((f) => f.id === fieldId);
    if (!existing) {
      throw new NotFoundException('Form field not found');
    }

    const supportsOptions = CHOICE_FIELD_TYPES.has(existing.type);
    if (input.options !== undefined && !supportsOptions) {
      throw new BadRequestException(`Field type ${existing.type} does not support options`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.registrationField.update({
        where: { id: existing.id },
        data: {
          ...(input.label !== undefined ? { label: input.label } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.placeholder !== undefined ? { placeholder: input.placeholder } : {}),
          ...(input.required !== undefined ? { required: input.required } : {}),
          ...(input.visible !== undefined ? { visible: input.visible } : {}),
          ...(input.defaultValue !== undefined ? { defaultValue: input.defaultValue } : {}),
          ...(input.validationRules !== undefined
            ? {
                validationRules: {
                  ...existing.validationRules,
                  ...input.validationRules,
                } as Prisma.InputJsonValue,
              }
            : {}),
        },
      });

      if (input.options !== undefined && supportsOptions) {
        await tx.registrationFieldOption.deleteMany({
          where: { fieldId: existing.id },
        });
        const rows = this.buildOptionRows(input.options);
        if (rows.length > 0) {
          await tx.registrationFieldOption.createMany({
            data: rows.map((row) => ({
              ...row,
              fieldId: existing.id,
            })),
          });
        }
      }
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async duplicateField(
    organizationId: string,
    eventId: string,
    fieldId: string,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    const index = form.fields.findIndex((f) => f.id === fieldId);
    if (index === -1) {
      throw new NotFoundException('Form field not found');
    }
    const source = form.fields[index]!;

    await this.prisma.$transaction(async (tx) => {
      for (let i = form.fields.length - 1; i > index; i--) {
        const f = form.fields[i]!;
        await tx.registrationField.update({
          where: { id: f.id },
          data: { position: i + 1 },
        });
      }

      await tx.registrationField.create({
        data: {
          formId: form.id,
          type: source.type,
          label: `${source.label} (Copy)`,
          description: source.description,
          placeholder: source.placeholder,
          required: source.required,
          visible: source.visible,
          defaultValue: source.defaultValue,
          position: index + 1,
          validationRules: source.validationRules as Prisma.InputJsonValue,
          ...(source.options.length > 0
            ? {
                options: {
                  create: source.options.map((o, idx) => ({
                    label: o.label,
                    value: o.value,
                    position: idx,
                  })),
                },
              }
            : {}),
        },
      });
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async deleteField(
    organizationId: string,
    eventId: string,
    fieldId: string,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    const existing = form.fields.find((f) => f.id === fieldId);
    if (!existing) {
      throw new NotFoundException('Form field not found');
    }

    const remaining = form.fields.filter((f) => f.id !== fieldId);

    await this.prisma.$transaction(async (tx) => {
      await tx.registrationField.delete({ where: { id: existing.id } });
      for (let i = 0; i < remaining.length; i++) {
        const f = remaining[i]!;
        if (f.position !== i) {
          await tx.registrationField.update({
            where: { id: f.id },
            data: { position: i },
          });
        }
      }
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async reorderFields(
    organizationId: string,
    eventId: string,
    input: ReorderFormFieldsInput,
  ): Promise<RegistrationFormDto> {
    const form = await this.getOrCreate(organizationId, eventId);
    const existingIds = new Set(form.fields.map((f) => f.id));

    if (
      input.fieldIds.length !== existingIds.size ||
      new Set(input.fieldIds).size !== existingIds.size ||
      input.fieldIds.some((id) => !existingIds.has(id))
    ) {
      throw new BadRequestException(
        'fieldIds must contain every field ID belonging to this form exactly once',
      );
    }

    await this.prisma.$transaction(
      input.fieldIds.map((id, index) =>
        this.prisma.registrationField.update({
          where: { id },
          data: { position: index },
        }),
      ),
    );

    return this.getOrCreate(organizationId, eventId);
  }

  async getPublicFormBySlug(slug: string): Promise<RegistrationFormDto> {
    const event = await this.eventsService.getPublicEventBySlug(slug);
    const form = await this.getOrCreate(event.organizationId, event.id);
    return {
      ...form,
      fields: form.fields.filter((f) => f.visible),
    };
  }

  async uploadPublicAttachment(slug: string, file: Express.Multer.File | undefined) {
    const event = await this.eventsService.getPublicEventBySlug(slug);
    if (!event.registrationOpen) {
      throw new BadRequestException('Registration is currently closed for this event');
    }

    const uploaded = await this.storageService.uploadRegistrationAttachment(file);
    const record = await this.prisma.uploadedRegistrationFile.create({
      data: {
        eventId: event.id,
        organizationId: event.organizationId,
        url: uploaded.url,
        publicId: uploaded.publicId,
        originalName: file?.originalname ?? 'attachment',
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
      },
    });

    return {
      file: {
        id: record.id,
        url: record.url,
        originalName: record.originalName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
      },
    };
  }
}
