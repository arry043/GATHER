'use client';

import * as React from 'react';
import type { FormResponseValue, RegistrationFieldDto } from '@gather/shared';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, apiFetch } from '@/lib/api-client';

export interface DynamicFormRendererProps {
  fields: RegistrationFieldDto[];
  values: Record<string, FormResponseValue>;
  errors?: Record<string, string>;
  onChange: (fieldId: string, value: FormResponseValue) => void;
  eventSlug?: string;
  isPreview?: boolean;
  disabled?: boolean;
}

export function DynamicFormRenderer({
  fields,
  values,
  errors = {},
  onChange,
  eventSlug,
  isPreview = false,
  disabled = false,
}: DynamicFormRendererProps) {
  const [uploadingField, setUploadingField] = React.useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = React.useState<Record<string, string>>({});

  const visibleFields = fields.filter((f) => f.visible);

  async function handleFileSelect(field: RegistrationFieldDto, file: File | undefined) {
    if (!file) return;
    if (isPreview || !eventSlug) {
      onChange(field.id, file.name);
      return;
    }

    setUploadingField(field.id);
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[field.id];
      return next;
    });

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ file: { url: string; originalName: string } }>(
        `/public/events/${eventSlug}/uploads`,
        {
          method: 'POST',
          body: formData,
        },
      );
      onChange(field.id, res.file.url);
    } catch (err) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.id]: err instanceof ApiError ? err.message : 'File upload failed',
      }));
    } finally {
      setUploadingField(null);
    }
  }

  return (
    <div className="flex flex-col gap-s16">
      {visibleFields.map((field) => {
        const val = values[field.id] ?? field.defaultValue ?? '';
        const fieldError = errors[field.id] || uploadErrors[field.id];
        const inputId = `reg-field-${field.id}`;

        return (
          <FormField
            key={field.id}
            label={field.label}
            htmlFor={inputId}
            required={field.required}
            hint={field.description ?? undefined}
            error={fieldError}
          >
            {field.type === 'SHORT_TEXT' ? (
              <Input
                id={inputId}
                type="text"
                placeholder={field.placeholder ?? ''}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'LONG_TEXT' ? (
              <Textarea
                id={inputId}
                rows={3}
                placeholder={field.placeholder ?? ''}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'EMAIL' ? (
              <Input
                id={inputId}
                type="email"
                placeholder={field.placeholder ?? 'name@example.org'}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'PHONE' ? (
              <Input
                id={inputId}
                type="tel"
                placeholder={field.placeholder ?? '+1 (415) 555-0192'}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'NUMBER' ? (
              <Input
                id={inputId}
                type="number"
                placeholder={field.placeholder ?? '0'}
                min={field.validationRules?.minValue}
                max={field.validationRules?.maxValue}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'DATE' ? (
              <Input
                id={inputId}
                type="date"
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'TIME' ? (
              <Input
                id={inputId}
                type="time"
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              />
            ) : field.type === 'DROPDOWN' ? (
              <Select
                id={inputId}
                value={typeof val === 'string' ? val : ''}
                hasError={Boolean(fieldError)}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.value)}
              >
                <option value="">{field.placeholder ?? 'Select an option…'}</option>
                {field.options.map((opt) => (
                  <option key={opt.id} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            ) : field.type === 'RADIO' || field.type === 'SINGLE_CHOICE' ? (
              <div role="radiogroup" aria-labelledby={inputId} className="flex flex-col gap-s8">
                {field.options.map((opt) => (
                  <label
                    key={opt.id}
                    className="inline-flex items-center gap-s8 cursor-pointer font-label text-label-sm text-ink-black"
                  >
                    <input
                      type="radio"
                      name={inputId}
                      value={opt.value}
                      checked={val === opt.value}
                      disabled={disabled}
                      onChange={() => onChange(field.id, opt.value)}
                      className="h-4 w-4 accent-ink-black"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            ) : field.type === 'MULTIPLE_CHOICE' ||
              (field.type === 'CHECKBOX' && field.options.length > 1) ? (
              <div className="flex flex-col gap-s8">
                {field.options.map((opt) => {
                  const arr = Array.isArray(val) ? val : [];
                  const checked = arr.includes(opt.value);
                  return (
                    <Checkbox
                      key={opt.id}
                      label={opt.label}
                      checked={checked}
                      disabled={disabled}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...arr, opt.value]
                          : arr.filter((v) => v !== opt.value);
                        onChange(field.id, next);
                      }}
                    />
                  );
                })}
              </div>
            ) : field.type === 'CHECKBOX' ? (
              <Checkbox
                id={inputId}
                label={field.options[0]?.label ?? 'I confirm'}
                checked={val === true || val === 'true'}
                disabled={disabled}
                onChange={(e) => onChange(field.id, e.target.checked)}
              />
            ) : field.type === 'FILE' ? (
              <div className="flex flex-col gap-s8">
                <input
                  id={inputId}
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  disabled={disabled || uploadingField === field.id}
                  onChange={(e) => handleFileSelect(field, e.target.files?.[0])}
                  className="font-label text-label-sm text-ink-black file:mr-s12 file:rounded-full file:border file:border-ink-black file:bg-paper-white file:px-s16 file:py-s4 file:font-label file:text-label-sm file:text-ink-black hover:file:bg-mist-gray"
                />
                {uploadingField === field.id ? (
                  <span className="font-label text-label-sm text-slate-gray">Uploading file…</span>
                ) : typeof val === 'string' && val ? (
                  <span className="font-mono text-mono-sm text-sienna-brown truncate">
                    Uploaded: {val}
                  </span>
                ) : null}
              </div>
            ) : null}
          </FormField>
        );
      })}
    </div>
  );
}
