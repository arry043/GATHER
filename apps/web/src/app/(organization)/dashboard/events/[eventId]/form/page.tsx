'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, Copy, GripVertical, Plus, Trash2, X } from 'lucide-react';
import {
  CHOICE_FIELD_TYPES,
  FIELD_REGISTRY,
  REGISTRATION_FIELD_TYPES,
  type EventDto,
  type FormResponseValue,
  type RegistrationFieldDto,
  type RegistrationFieldType,
  type RegistrationFormDto,
} from '@gather/shared';
import { DynamicFormRenderer } from '@/components/forms/dynamic-form-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function SortableFieldCard({
  field,
  isSelected,
  onSelect,
}: {
  field: RegistrationFieldDto;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: field.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        'rounded-lg p-s16 flex items-start justify-between gap-s12 cursor-pointer transition-colors duration-state-change',
        isSelected
          ? 'border-2 border-ink-black bg-paper-white'
          : 'border border-hairline bg-paper-white hover:bg-fog-white',
        !field.visible ? 'opacity-50' : '',
      )}
    >
      <div className="flex items-start gap-s12 min-w-0 flex-1">
        <button
          type="button"
          aria-label={`Reorder ${field.label}`}
          onClick={(e) => e.stopPropagation()}
          className="mt-s4 cursor-grab active:cursor-grabbing text-slate-gray shrink-0"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-s8 flex-wrap">
            <span className="font-label text-label-sm font-medium text-ink-black">
              {field.label}
              {field.required ? <span className="ml-s4 text-sienna-brown">*</span> : null}
            </span>
            <Badge variant="outline">{FIELD_REGISTRY[field.type]?.label ?? field.type}</Badge>
          </div>
          {field.description ? (
            <p className="mt-s4 font-label text-label-sm text-slate-gray">{field.description}</p>
          ) : null}
        </div>
      </div>

      {isSelected ? <Badge variant="solid">Selected</Badge> : null}
    </div>
  );
}

export default function RegistrationFormBuilderPage() {
  const params = useParams<{ eventId: string }>();
  const { pushToast } = useToast();

  const [event, setEvent] = React.useState<EventDto | null>(null);
  const [form, setForm] = React.useState<RegistrationFormDto | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [previewMode, setPreviewMode] = React.useState(false);
  const [device, setDevice] = React.useState<'desktop' | 'mobile'>('desktop');
  const [previewValues, setPreviewValues] = React.useState<Record<string, FormResponseValue>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [evtRes, formRes] = await Promise.all([
          apiFetch<{ event: EventDto }>(`/events/${params.eventId}`),
          apiFetch<{ form: RegistrationFormDto }>(`/events/${params.eventId}/form`),
        ]);
        if (cancelled) return;
        setEvent(evtRes.event);
        setForm(formRes.form);
        setSelectedId(formRes.form.fields[0]?.id ?? null);
      } catch (err) {
        pushToast({
          title: 'Failed to load form builder',
          description: err instanceof ApiError ? err.message : 'Please try again.',
          tone: 'accent',
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.eventId, pushToast]);

  const selectedField = React.useMemo(
    () => form?.fields.find((f) => f.id === selectedId) ?? null,
    [form, selectedId],
  );

  async function handleAddField(type: RegistrationFieldType) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ form: RegistrationFormDto }>(`/events/${event.id}/form/fields`, {
        method: 'POST',
        body: JSON.stringify({ type }),
      });
      setForm(res.form);
      const newest = res.form.fields[res.form.fields.length - 1];
      if (newest) setSelectedId(newest.id);
      pushToast({ title: `Added ${FIELD_REGISTRY[type].label}` });
    } catch (err) {
      pushToast({
        title: 'Unable to add field',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDragEnd(dragEvent: DragEndEvent) {
    const { active, over } = dragEvent;
    if (!over || active.id === over.id || !form || !event) return;

    const oldIndex = form.fields.findIndex((f) => f.id === active.id);
    const newIndex = form.fields.findIndex((f) => f.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(form.fields, oldIndex, newIndex).map((f, idx) => ({
      ...f,
      position: idx,
    }));
    setForm({ ...form, fields: reordered });

    try {
      const res = await apiFetch<{ form: RegistrationFormDto }>(
        `/events/${event.id}/form/fields/reorder`,
        {
          method: 'PATCH',
          body: JSON.stringify({ fieldIds: reordered.map((f) => f.id) }),
        },
      );
      setForm(res.form);
    } catch (err) {
      pushToast({
        title: 'Reorder failed',
        description: err instanceof ApiError ? err.message : 'Could not persist field order.',
        tone: 'accent',
      });
    }
  }

  function updateLocalField(fieldId: string, patch: Partial<RegistrationFieldDto>) {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fields: prev.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
      };
    });
  }

  async function persistField(field: RegistrationFieldDto) {
    if (!event) return;
    setSaving(true);
    try {
      const supportsOptions = CHOICE_FIELD_TYPES.has(field.type);
      const res = await apiFetch<{ form: RegistrationFormDto }>(
        `/events/${event.id}/form/fields/${field.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            label: field.label,
            description: field.description,
            placeholder: field.placeholder,
            required: field.required,
            visible: field.visible,
            defaultValue: field.defaultValue,
            validationRules: field.validationRules,
            ...(supportsOptions
              ? {
                  options: field.options.map((o) => ({
                    label: o.label,
                    value: o.value,
                  })),
                }
              : {}),
          }),
        },
      );
      setForm(res.form);
      pushToast({ title: 'Field saved' });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description: err instanceof ApiError ? err.message : 'Invalid field settings.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicateField(fieldId: string) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ form: RegistrationFormDto }>(
        `/events/${event.id}/form/fields/${fieldId}/duplicate`,
        { method: 'POST' },
      );
      setForm(res.form);
      pushToast({ title: 'Field duplicated' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteField(fieldId: string) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ form: RegistrationFormDto }>(
        `/events/${event.id}/form/fields/${fieldId}`,
        { method: 'DELETE' },
      );
      setForm(res.form);
      if (selectedId === fieldId) {
        setSelectedId(res.form.fields[0]?.id ?? null);
      }
      pushToast({ title: 'Field removed' });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !event || !form) {
    return (
      <div className="flex flex-col gap-s24">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const def = selectedField ? FIELD_REGISTRY[selectedField.type] : null;

  return (
    <div className="flex flex-col gap-s16 -mx-s16 sm:-mx-s32 -my-s16 sm:-my-s32 min-h-[calc(100vh-80px)]">
      {/* Top Toolbar */}
      <header className="bg-paper-white border-b border-hairline px-s16 sm:px-s24 py-s12 flex flex-wrap items-center justify-between gap-s12">
        <div className="flex items-center gap-s12 min-w-0">
          <Link
            href={`/dashboard/events/${event.id}`}
            className="inline-flex items-center gap-s4 rounded-full border border-hairline px-s12 py-s4 font-label text-label-sm text-ink-black hover:bg-mist-gray shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Event</span>
          </Link>
          <div className="min-w-0">
            <p className="font-body text-body-md font-medium text-ink-black truncate">
              Registration Form — {event.title}
            </p>
            <p className="font-label text-label-sm text-slate-gray">
              {form.fields.length} fields · {saving ? 'Saving…' : 'Synced with public registration'}
            </p>
          </div>
        </div>

        <div className="flex items-center rounded-full bg-mist-gray p-s4">
          {(['desktop', 'mobile'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDevice(d)}
              className={cn(
                'rounded-full px-s12 py-s4 font-label text-label-sm capitalize transition-colors duration-state-change',
                device === d
                  ? 'bg-paper-white text-ink-black'
                  : 'text-slate-gray hover:text-ink-black',
              )}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-s12">
          <Button
            variant={previewMode ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setPreviewMode((p) => !p)}
          >
            {previewMode ? 'Back to editor' : 'Live preview'}
          </Button>
        </div>
      </header>

      {/* Three-Panel Form Builder */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Panel: Field Palette */}
        <aside className="lg:col-span-3 bg-paper-white border-r border-hairline p-s20 flex flex-col gap-s16">
          <h2 className="font-label text-label-sm font-medium text-ink-black">Available fields</h2>
          <div className="grid grid-cols-2 gap-s8">
            {REGISTRATION_FIELD_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                disabled={saving}
                onClick={() => handleAddField(type)}
                className="rounded-lg border border-hairline bg-fog-white p-s12 text-left hover:bg-mist-gray transition-colors duration-state-change flex items-center gap-s8"
              >
                <Plus className="h-3.5 w-3.5 text-slate-gray shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm text-ink-black truncate">
                  {FIELD_REGISTRY[type].label}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Live Form Canvas */}
        <main className="lg:col-span-6 p-s16 sm:p-s24 bg-fog-white overflow-y-auto flex justify-center">
          <div
            className={cn(
              'w-full rounded-2xl bg-paper-white border border-hairline p-s24 sm:p-s32 flex flex-col gap-s20 h-fit',
              device === 'mobile' ? 'max-w-[390px]' : 'max-w-xl',
            )}
          >
            <div>
              <h1 className="font-heading text-heading-mobile text-ink-black mb-s4">
                {form.title}
              </h1>
              <p className="font-label text-label-sm text-slate-gray">
                {form.description ?? 'Fields marked with * are required.'}
              </p>
            </div>

            {previewMode ? (
              <DynamicFormRenderer
                fields={form.fields}
                values={previewValues}
                isPreview
                onChange={(fieldId, val) =>
                  setPreviewValues((prev) => ({ ...prev, [fieldId]: val }))
                }
              />
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={form.fields.map((f) => f.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="flex flex-col gap-s12">
                    {form.fields.map((field) => (
                      <SortableFieldCard
                        key={field.id}
                        field={field}
                        isSelected={field.id === selectedId}
                        onSelect={() => setSelectedId(field.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </main>

        {/* Right Panel: Field Configuration */}
        <aside className="lg:col-span-3 bg-paper-white border-l border-hairline p-s20 flex flex-col gap-s16 overflow-y-auto">
          {selectedField && def ? (
            <>
              <div className="flex items-center justify-between border-b border-hairline pb-s12">
                <div>
                  <h2 className="font-body text-body-md font-medium text-ink-black">
                    Field settings
                  </h2>
                  <span className="font-label text-label-sm text-slate-gray">{def.label}</span>
                </div>
                <div className="flex items-center gap-s4">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Duplicate field"
                    onClick={() => handleDuplicateField(selectedField.id)}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Delete field"
                    className="text-sienna-brown hover:bg-blush-peach"
                    onClick={() => handleDeleteField(selectedField.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <FormField label="Field label" htmlFor="fld-label">
                <Input
                  id="fld-label"
                  value={selectedField.label}
                  onChange={(e) => updateLocalField(selectedField.id, { label: e.target.value })}
                />
              </FormField>

              <FormField label="Help text" htmlFor="fld-help">
                <Input
                  id="fld-help"
                  value={selectedField.description ?? ''}
                  onChange={(e) =>
                    updateLocalField(selectedField.id, { description: e.target.value || null })
                  }
                />
              </FormField>

              {def.supportedProperties.includes('placeholder') ? (
                <FormField label="Placeholder" htmlFor="fld-placeholder">
                  <Input
                    id="fld-placeholder"
                    value={selectedField.placeholder ?? ''}
                    onChange={(e) =>
                      updateLocalField(selectedField.id, { placeholder: e.target.value || null })
                    }
                  />
                </FormField>
              ) : null}

              <div className="flex flex-col gap-s8 py-s4">
                <Checkbox
                  label="Required field"
                  checked={selectedField.required}
                  onChange={(e) =>
                    updateLocalField(selectedField.id, { required: e.target.checked })
                  }
                />
                <Checkbox
                  label="Visible on registration form"
                  checked={selectedField.visible}
                  onChange={(e) =>
                    updateLocalField(selectedField.id, { visible: e.target.checked })
                  }
                />
              </div>

              {def.supportedProperties.includes('minLength') ? (
                <div className="grid grid-cols-2 gap-s12">
                  <FormField label="Min length" htmlFor="fld-minlen">
                    <Input
                      id="fld-minlen"
                      type="number"
                      value={selectedField.validationRules.minLength ?? ''}
                      onChange={(e) =>
                        updateLocalField(selectedField.id, {
                          validationRules: {
                            ...selectedField.validationRules,
                            minLength: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label="Max length" htmlFor="fld-maxlen">
                    <Input
                      id="fld-maxlen"
                      type="number"
                      value={selectedField.validationRules.maxLength ?? ''}
                      onChange={(e) =>
                        updateLocalField(selectedField.id, {
                          validationRules: {
                            ...selectedField.validationRules,
                            maxLength: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                    />
                  </FormField>
                </div>
              ) : null}

              {def.supportedProperties.includes('minValue') ? (
                <div className="grid grid-cols-2 gap-s12">
                  <FormField label="Min value" htmlFor="fld-minval">
                    <Input
                      id="fld-minval"
                      type="number"
                      value={selectedField.validationRules.minValue ?? ''}
                      onChange={(e) =>
                        updateLocalField(selectedField.id, {
                          validationRules: {
                            ...selectedField.validationRules,
                            minValue: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label="Max value" htmlFor="fld-maxval">
                    <Input
                      id="fld-maxval"
                      type="number"
                      value={selectedField.validationRules.maxValue ?? ''}
                      onChange={(e) =>
                        updateLocalField(selectedField.id, {
                          validationRules: {
                            ...selectedField.validationRules,
                            maxValue: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                    />
                  </FormField>
                </div>
              ) : null}

              <FormField label="Custom error message" htmlFor="fld-errmsg">
                <Input
                  id="fld-errmsg"
                  placeholder="Optional custom error"
                  value={selectedField.validationRules.customErrorMessage ?? ''}
                  onChange={(e) =>
                    updateLocalField(selectedField.id, {
                      validationRules: {
                        ...selectedField.validationRules,
                        customErrorMessage: e.target.value || undefined,
                      },
                    })
                  }
                />
              </FormField>

              {def.supportsOptions ? (
                <div className="border-t border-hairline pt-s16 flex flex-col gap-s8">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm font-medium text-ink-black">
                      Options
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIndex = selectedField.options.length + 1;
                        updateLocalField(selectedField.id, {
                          options: [
                            ...selectedField.options,
                            {
                              id: `new-${Date.now()}`,
                              label: `Option ${nextIndex}`,
                              value: `option_${nextIndex}`,
                              position: selectedField.options.length,
                            },
                          ],
                        });
                      }}
                      className="font-label text-label-sm text-ink-black hover:underline"
                    >
                      + Add
                    </button>
                  </div>

                  <div className="flex flex-col gap-s8">
                    {selectedField.options.map((opt, idx) => (
                      <div key={opt.id} className="flex items-center gap-s8">
                        <Input
                          value={opt.label}
                          onChange={(e) => {
                            const nextLabel = e.target.value;
                            const nextOpts = selectedField.options.map((o, i) =>
                              i === idx
                                ? {
                                    ...o,
                                    label: nextLabel,
                                    value:
                                      nextLabel
                                        .toLowerCase()
                                        .replace(/[^a-z0-9]+/g, '-')
                                        .replace(/^-+|-+$/g, '') || o.value,
                                  }
                                : o,
                            );
                            updateLocalField(selectedField.id, { options: nextOpts });
                          }}
                        />
                        <button
                          type="button"
                          aria-label="Remove option"
                          onClick={() => {
                            const nextOpts = selectedField.options.filter((_, i) => i !== idx);
                            updateLocalField(selectedField.id, { options: nextOpts });
                          }}
                          className="text-slate-gray hover:text-ink-black shrink-0"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <Button
                variant="primary"
                size="md"
                isLoading={saving}
                onClick={() => persistField(selectedField)}
                className="w-full mt-s8"
              >
                Save field
              </Button>
            </>
          ) : (
            <p className="font-label text-label-sm text-slate-gray">
              Select a field on the canvas to configure its properties.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
