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
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  LANDING_PAGE_TEMPLATES,
  SECTION_ALIGNMENTS,
  SECTION_BACKGROUNDS,
  SECTION_BUTTON_STYLES,
  SECTION_REGISTRY,
  SECTION_SPACINGS,
  SECTION_TYPES,
  TEMPLATE_PRESETS,
  type EventDto,
  type LandingPageDto,
  type LandingPageSectionDto,
  type LandingPageSectionType,
  type LandingPageTemplate,
  type SectionAppearance,
  type SectionContent,
} from '@gather/shared';
import { LandingPageRenderer } from '@/components/landing-page/section-renderer';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

function SortableSectionRow({
  section,
  isSelected,
  onSelect,
  onToggleVisible,
}: {
  section: LandingPageSectionDto;
  isSelected: boolean;
  onSelect: () => void;
  onToggleVisible: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: section.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const label = SECTION_REGISTRY[section.type]?.label ?? section.type;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center justify-between rounded-lg px-s12 py-s8 transition-colors duration-state-change',
        isSelected
          ? 'bg-ink-black text-paper-white'
          : 'bg-fog-white text-ink-black hover:bg-mist-gray',
      )}
    >
      <div className="flex items-center gap-s8 min-w-0 flex-1">
        <button
          type="button"
          aria-label={`Reorder ${label}`}
          className={cn(
            'cursor-grab active:cursor-grabbing shrink-0',
            isSelected ? 'text-paper-white' : 'text-slate-gray',
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onSelect}
          className="font-label text-label-sm truncate text-left flex-1"
        >
          {label}
        </button>
      </div>

      <button
        type="button"
        onClick={onToggleVisible}
        aria-label={section.visible ? `Hide ${label}` : `Show ${label}`}
        className={cn(
          'ml-s8 shrink-0',
          isSelected ? 'text-paper-white' : 'text-slate-gray hover:text-ink-black',
        )}
      >
        {section.visible ? (
          <Eye className="h-4 w-4" aria-hidden="true" />
        ) : (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default function LandingPageBuilderPage() {
  const params = useParams<{ eventId: string }>();
  const { pushToast } = useToast();

  const [event, setEvent] = React.useState<EventDto | null>(null);
  const [landingPage, setLandingPage] = React.useState<LandingPageDto | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [device, setDevice] = React.useState<PreviewDevice>('desktop');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const [addModalOpen, setAddModalOpen] = React.useState(false);

  // Undo / Redo snapshots
  const [past, setPast] = React.useState<LandingPageDto[]>([]);
  const [future, setFuture] = React.useState<LandingPageDto[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [evtRes, lpRes] = await Promise.all([
          apiFetch<{ event: EventDto }>(`/events/${params.eventId}`),
          apiFetch<{ landingPage: LandingPageDto }>(`/events/${params.eventId}/landing-page`),
        ]);
        if (cancelled) return;
        setEvent(evtRes.event);
        setLandingPage(lpRes.landingPage);
        setSelectedId(lpRes.landingPage.sections[0]?.id ?? null);
      } catch (err) {
        pushToast({
          title: 'Failed to load builder',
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

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  const applyServerPage = React.useCallback((nextPage: LandingPageDto, recordHistory = true) => {
    setLandingPage((prev) => {
      if (prev && recordHistory) {
        setPast((p) => [...p.slice(-14), prev]);
        setFuture([]);
      }
      return nextPage;
    });
    setSelectedId((prevSel) => {
      if (prevSel && nextPage.sections.some((s) => s.id === prevSel)) return prevSel;
      return nextPage.sections[0]?.id ?? null;
    });
  }, []);

  const selectedSection = React.useMemo(
    () => landingPage?.sections.find((s) => s.id === selectedId) ?? null,
    [landingPage, selectedId],
  );

  async function handleSelectTemplate(template: LandingPageTemplate) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page`,
        {
          method: 'PUT',
          body: JSON.stringify({ template, applyTemplatePreset: true }),
        },
      );
      applyServerPage(res.landingPage);
      pushToast({ title: `Applied ${TEMPLATE_PRESETS[template].name} template` });
    } catch (err) {
      pushToast({
        title: 'Template update failed',
        description: err instanceof ApiError ? err.message : 'Unable to switch template.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }


  async function handleAddSection(type: LandingPageSectionType) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections`,
        {
          method: 'POST',
          body: JSON.stringify({ type }),
        },
      );
      applyServerPage(res.landingPage);
      const newest = res.landingPage.sections[res.landingPage.sections.length - 1];
      if (newest) setSelectedId(newest.id);
      setAddModalOpen(false);
      pushToast({ title: `Added ${SECTION_REGISTRY[type].label}` });
    } catch (err) {
      pushToast({
        title: 'Unable to add section',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }


  async function handleDragEnd(dragEvent: DragEndEvent) {
    const { active, over } = dragEvent;
    if (!over || active.id === over.id || !landingPage || !event) return;

    const oldIndex = landingPage.sections.findIndex((s) => s.id === active.id);
    const newIndex = landingPage.sections.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(landingPage.sections, oldIndex, newIndex).map((s, idx) => ({
      ...s,
      order: idx,
    }));
    const optimistic: LandingPageDto = { ...landingPage, sections: reordered };
    applyServerPage(optimistic);

    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections/reorder`,
        {
          method: 'PATCH',
          body: JSON.stringify({ sectionIds: reordered.map((s) => s.id) }),
        },
      );
      setLandingPage(res.landingPage);
    } catch (err) {
      pushToast({
        title: 'Reorder failed',
        description: err instanceof ApiError ? err.message : 'Could not persist order.',
        tone: 'accent',
      });
    }
  }

  function updateLocalSection(
    sectionId: string,
    patch: {
      visible?: boolean;
      content?: Partial<SectionContent>;
      appearance?: Partial<SectionAppearance>;
    },
  ) {
    setHasUnsavedChanges(true);
    setLandingPage((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            ...(patch.visible !== undefined ? { visible: patch.visible } : {}),
            content: patch.content ? { ...s.content, ...patch.content } : s.content,
            appearance: patch.appearance ? { ...s.appearance, ...patch.appearance } : s.appearance,
          };
        }),
      };
    });
  }

  async function persistSection(section: LandingPageSectionDto) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections/${section.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            visible: section.visible,
            content: section.content,
            appearance: section.appearance,
          }),
        },
      );
      applyServerPage(res.landingPage);
      setHasUnsavedChanges(false);
      pushToast({ title: 'Section saved' });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description: err instanceof ApiError ? err.message : 'Invalid section configuration.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }


  async function handleToggleVisibility(section: LandingPageSectionDto) {
    if (!event) return;
    const nextVisible = !section.visible;
    updateLocalSection(section.id, { visible: nextVisible });
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections/${section.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ visible: nextVisible }),
        },
      );
      setLandingPage(res.landingPage);
    } catch {
      updateLocalSection(section.id, { visible: section.visible });
    }
  }

  async function handleDuplicateSection(sectionId: string) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections/${sectionId}/duplicate`,
        { method: 'POST' },
      );
      applyServerPage(res.landingPage);
      pushToast({ title: 'Section duplicated' });
    } finally {
      setSaving(false);
    }
  }


  async function handleDeleteSection(sectionId: string) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page/sections/${sectionId}`,
        { method: 'DELETE' },
      );
      applyServerPage(res.landingPage);
      pushToast({ title: 'Section deleted' });
    } finally {
      setSaving(false);
    }
  }


  async function handlePublishEvent() {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/publish`, {
        method: 'POST',
      });
      setEvent(res.event);
      pushToast({
        title: 'Event published',
        description: `Live at /event/${res.event.slug}`,
      });
    } catch (err) {
      pushToast({
        title: 'Publish failed',
        description: err instanceof ApiError ? err.message : 'Unable to publish.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleThemeChange(
    patch: Partial<{ headingFont: 'serif' | 'sans'; accentTone: 'peach' | 'ink'; buttonRadius: 'pill' | 'rounded' }>,
  ) {
    if (!event || !landingPage) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ landingPage: LandingPageDto }>(
        `/events/${event.id}/landing-page`,
        {
          method: 'PUT',
          body: JSON.stringify({
            theme: {
              ...landingPage.theme,
              ...patch,
            },
          }),
        },
      );
      applyServerPage(res.landingPage);
      pushToast({ title: 'Theme updated' });
    } catch (err) {
      pushToast({
        title: 'Theme update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update theme.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSectionImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !event || !selectedSection) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/media`, {
        method: 'POST',
        body: formData,
      });
      const uploaded = res.event.media?.[res.event.media.length - 1];
      if (uploaded?.url) {
        updateLocalSection(selectedSection.id, {
          content: { imageUrl: uploaded.url },
        });
        pushToast({ title: 'Image uploaded', description: 'Click Save section to persist.' });
      }
    } catch (err) {
      pushToast({
        title: 'Image upload failed',
        description: err instanceof ApiError ? err.message : 'Invalid image file.',
        tone: 'accent',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  function handleUndo() {
    if (past.length === 0 || !landingPage) return;
    const previous = past[past.length - 1]!;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [landingPage, ...f]);
    setLandingPage(previous);
  }

  function handleRedo() {
    if (future.length === 0 || !landingPage) return;
    const next = future[0]!;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, landingPage]);
    setLandingPage(next);
  }

  if (loading || !event || !landingPage) {
    return (
      <div className="flex flex-col gap-s24">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-s16 -mx-s16 sm:-mx-s32 -my-s16 sm:-my-s32 min-h-[calc(100vh-80px)]">
      {/* Top Builder Toolbar */}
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
              {event.title}
            </p>
            <p className="font-label text-label-sm text-slate-gray">
              Landing Page Builder · {saving ? 'Saving…' : hasUnsavedChanges ? 'Unsaved changes' : 'Ready'}
            </p>
          </div>
        </div>

        {/* History + Device Preview Switcher */}
        <div className="flex items-center gap-s8">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Undo"
            disabled={past.length === 0}
            onClick={handleUndo}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Redo"
            disabled={future.length === 0}
            onClick={handleRedo}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </Button>

          <div className="flex items-center rounded-full bg-mist-gray p-s4 ml-s8">
            {(['desktop', 'tablet', 'mobile'] as const).map((d) => (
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
        </div>

        <div className="flex items-center gap-s12">
          {event.status === 'PUBLISHED' ? (
            <Link
              href={`/event/${event.slug}`}
              target="_blank"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
            >
              View live
            </Link>
          ) : (
            <Button variant="primary" size="sm" isLoading={saving} onClick={handlePublishEvent}>
              Publish page
            </Button>
          )}
        </div>
      </header>

      {/* Three-Pane Builder Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Sidebar: Templates & Sections */}
        <aside className="lg:col-span-3 bg-paper-white border-r border-hairline p-s20 flex flex-col gap-s24">
          <div>
            <div className="flex items-center justify-between mb-s12">
              <h2 className="font-label text-label-sm font-medium text-ink-black">Template</h2>
              <span className="font-label text-label-sm text-slate-gray">3 presets</span>
            </div>
            <div className="grid grid-cols-3 gap-s8">
              {LANDING_PAGE_TEMPLATES.map((tpl) => {
                const active = landingPage.template === tpl;
                return (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className={cn(
                      'rounded-lg p-s8 text-left transition-colors duration-state-change',
                      active
                        ? 'border-2 border-ink-black bg-fog-white'
                        : 'border border-hairline bg-paper-white hover:bg-fog-white',
                    )}
                  >
                    <span
                      className={cn(
                        'font-label text-label-sm block',
                        active ? 'font-medium text-ink-black' : 'text-slate-gray',
                      )}
                    >
                      {TEMPLATE_PRESETS[tpl].name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-s12 pt-s12 border-t border-hairline">
            <h2 className="font-label text-label-sm font-medium text-ink-black">Theme</h2>
            <FormField label="Heading font" htmlFor="theme-heading-font">
              <Select
                id="theme-heading-font"
                value={landingPage.theme.headingFont}
                onChange={(e) =>
                  void handleThemeChange({ headingFont: e.target.value as 'serif' | 'sans' })
                }
              >
                <option value="serif">Editorial Serif</option>
                <option value="sans">Modern Sans</option>
              </Select>
            </FormField>
            <div className="grid grid-cols-2 gap-s8">
              <FormField label="Accent" htmlFor="theme-accent-tone">
                <Select
                  id="theme-accent-tone"
                  value={landingPage.theme.accentTone}
                  onChange={(e) =>
                    void handleThemeChange({ accentTone: e.target.value as 'peach' | 'ink' })
                  }
                >
                  <option value="peach">Peach</option>
                  <option value="ink">Ink</option>
                </Select>
              </FormField>
              <FormField label="Buttons" htmlFor="theme-btn-radius">
                <Select
                  id="theme-btn-radius"
                  value={landingPage.theme.buttonRadius}
                  onChange={(e) =>
                    void handleThemeChange({ buttonRadius: e.target.value as 'pill' | 'rounded' })
                  }
                >
                  <option value="pill">Pill</option>
                  <option value="rounded">Rounded</option>
                </Select>
              </FormField>
            </div>
          </div>

          <div className="flex flex-col gap-s8">
            <div className="flex items-center justify-between mb-s4">
              <h2 className="font-label text-label-sm font-medium text-ink-black">Sections</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-s4 font-label text-label-sm text-ink-black hover:underline"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add section</span>
              </button>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={landingPage.sections.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-s4">
                  {landingPage.sections.map((section) => (
                    <SortableSectionRow
                      key={section.id}
                      section={section}
                      isSelected={section.id === selectedId}
                      onSelect={() => setSelectedId(section.id)}
                      onToggleVisible={() => handleToggleVisibility(section)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </aside>

        {/* Center Live Preview Canvas */}
        <section
          aria-label="Live page preview"
          className="lg:col-span-6 bg-fog-white p-s16 sm:p-s24 overflow-y-auto flex justify-center"
        >
          <div
            className={cn(
              'w-full rounded-2xl border border-hairline bg-paper-white shadow-elevated overflow-hidden transition-all duration-surface-enter',
              device === 'desktop'
                ? 'max-w-full'
                : device === 'tablet'
                  ? 'max-w-[768px]'
                  : 'max-w-[390px]',
            )}
          >
            <LandingPageRenderer
              landingPage={landingPage}
              event={event}
              selectedSectionId={selectedId}
              onSelectSection={(id) => setSelectedId(id)}
            />
          </div>
        </section>

        {/* Right Inspector Panel */}
        <aside className="lg:col-span-3 bg-paper-white border-l border-hairline p-s20 flex flex-col gap-s20 overflow-y-auto">
          {selectedSection ? (
            <>
              <div className="flex items-center justify-between gap-s8 pb-s12 border-b border-hairline">
                <h2 className="font-body text-body-md font-medium text-ink-black truncate">
                  {SECTION_REGISTRY[selectedSection.type]?.label ?? selectedSection.type}
                </h2>
                <div className="flex items-center gap-s4 shrink-0">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Duplicate section"
                    onClick={() => handleDuplicateSection(selectedSection.id)}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Delete section"
                    className="text-sienna-brown hover:bg-blush-peach"
                    onClick={() => handleDeleteSection(selectedSection.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <FormField label="Eyebrow" htmlFor="insp-eyebrow">
                <Input
                  id="insp-eyebrow"
                  value={selectedSection.content.eyebrow ?? ''}
                  onChange={(e) =>
                    updateLocalSection(selectedSection.id, {
                      content: { eyebrow: e.target.value },
                    })
                  }
                />
              </FormField>

              <FormField label="Heading" htmlFor="insp-heading">
                <Input
                  id="insp-heading"
                  value={selectedSection.content.heading ?? ''}
                  onChange={(e) =>
                    updateLocalSection(selectedSection.id, {
                      content: { heading: e.target.value },
                    })
                  }
                />
              </FormField>

              <FormField label="Subheading" htmlFor="insp-subheading">
                <Textarea
                  id="insp-subheading"
                  rows={2}
                  value={selectedSection.content.subheading ?? ''}
                  onChange={(e) =>
                    updateLocalSection(selectedSection.id, {
                      content: { subheading: e.target.value },
                    })
                  }
                />
              </FormField>

              <FormField label="Body copy" htmlFor="insp-body">
                <Textarea
                  id="insp-body"
                  rows={3}
                  value={selectedSection.content.body ?? ''}
                  onChange={(e) =>
                    updateLocalSection(selectedSection.id, {
                      content: { body: e.target.value },
                    })
                  }
                />
              </FormField>

              {selectedSection.type === 'HERO' || selectedSection.type === 'CTA' ? (
                <FormField label="Primary button label" htmlFor="insp-cta">
                  <Input
                    id="insp-cta"
                    value={selectedSection.content.primaryCtaLabel ?? ''}
                    onChange={(e) =>
                      updateLocalSection(selectedSection.id, {
                        content: { primaryCtaLabel: e.target.value },
                      })
                    }
                  />
                </FormField>
              ) : null}

              <div className="flex flex-col gap-s8">
                <FormField label="Section image URL" htmlFor="insp-img-url">
                  <Input
                    id="insp-img-url"
                    type="url"
                    placeholder="https://..."
                    value={selectedSection.content.imageUrl ?? ''}
                    onChange={(e) =>
                      updateLocalSection(selectedSection.id, {
                        content: { imageUrl: e.target.value },
                      })
                    }
                  />
                </FormField>
                <label className="inline-flex w-fit cursor-pointer items-center justify-center rounded-full border border-ink-black px-s12 py-s4 font-label text-label-sm text-ink-black hover:bg-mist-gray">
                  <span>{uploadingImage ? 'Uploading…' : 'Upload section image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingImage}
                    onChange={handleSectionImageUpload}
                  />
                </label>
              </div>

              {['SPEAKERS', 'SCHEDULE', 'SPONSORS', 'FAQ', 'GALLERY', 'OVERVIEW', 'ABOUT'].includes(
                selectedSection.type,
              ) ? (
                <div className="pt-s12 border-t border-hairline flex flex-col gap-s12">
                  <div className="flex items-center justify-between">
                    <h3 className="font-label text-label-sm font-medium text-ink-black">
                      Structured items
                    </h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const existingItems = selectedSection.content.items ?? [];
                        updateLocalSection(selectedSection.id, {
                          content: {
                            items: [
                              ...existingItems,
                              {
                                id: `item-${Date.now()}`,
                                title: 'New item',
                                subtitle: '',
                                meta: '',
                                description: '',
                              },
                            ],
                          },
                        });
                      }}
                    >
                      <Plus className="h-3.5 w-3.5 mr-s4" />
                      Add item
                    </Button>
                  </div>

                  {(selectedSection.content.items ?? []).map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-hairline bg-fog-white p-s12 flex flex-col gap-s8"
                    >
                      <div className="flex items-center justify-between gap-s8">
                        <span className="font-label text-label-sm text-slate-gray">
                          Item {idx + 1}
                        </span>
                        <div className="flex items-center gap-s4">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Move item up"
                            disabled={idx === 0}
                            onClick={() => {
                              const next = [...(selectedSection.content.items ?? [])];
                              const [moved] = next.splice(idx, 1);
                              if (moved) next.splice(idx - 1, 0, moved);
                              updateLocalSection(selectedSection.id, { content: { items: next } });
                            }}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Move item down"
                            disabled={idx === (selectedSection.content.items?.length ?? 0) - 1}
                            onClick={() => {
                              const next = [...(selectedSection.content.items ?? [])];
                              const [moved] = next.splice(idx, 1);
                              if (moved) next.splice(idx + 1, 0, moved);
                              updateLocalSection(selectedSection.id, { content: { items: next } });
                            }}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Remove item"
                            onClick={() => {
                              const next = (selectedSection.content.items ?? []).filter(
                                (it) => it.id !== item.id,
                              );
                              updateLocalSection(selectedSection.id, { content: { items: next } });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-sienna-brown" />
                          </Button>
                        </div>
                      </div>
                      <Input
                        placeholder="Title"
                        value={item.title}
                        onChange={(e) => {
                          const next = (selectedSection.content.items ?? []).map((it) =>
                            it.id === item.id ? { ...it, title: e.target.value } : it,
                          );
                          updateLocalSection(selectedSection.id, { content: { items: next } });
                        }}
                      />
                      <Input
                        placeholder="Subtitle / Role / Time"
                        value={item.subtitle ?? ''}
                        onChange={(e) => {
                          const next = (selectedSection.content.items ?? []).map((it) =>
                            it.id === item.id ? { ...it, subtitle: e.target.value } : it,
                          );
                          updateLocalSection(selectedSection.id, { content: { items: next } });
                        }}
                      />
                      <Textarea
                        rows={2}
                        placeholder="Description"
                        value={item.description ?? ''}
                        onChange={(e) => {
                          const next = (selectedSection.content.items ?? []).map((it) =>
                            it.id === item.id ? { ...it, description: e.target.value } : it,
                          );
                          updateLocalSection(selectedSection.id, { content: { items: next } });
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="pt-s12 border-t border-hairline flex flex-col gap-s12">
                <h3 className="font-label text-label-sm font-medium text-ink-black">Appearance</h3>

                <FormField label="Background surface" htmlFor="insp-bg">
                  <Select
                    id="insp-bg"
                    value={selectedSection.appearance.background}
                    onChange={(e) =>
                      updateLocalSection(selectedSection.id, {
                        appearance: {
                          background: e.target.value as SectionAppearance['background'],
                        },
                      })
                    }
                  >
                    {SECTION_BACKGROUNDS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <div className="grid grid-cols-2 gap-s12">
                  <FormField label="Alignment" htmlFor="insp-align">
                    <Select
                      id="insp-align"
                      value={selectedSection.appearance.alignment}
                      onChange={(e) =>
                        updateLocalSection(selectedSection.id, {
                          appearance: {
                            alignment: e.target.value as SectionAppearance['alignment'],
                          },
                        })
                      }
                    >
                      {SECTION_ALIGNMENTS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Spacing" htmlFor="insp-spacing">
                    <Select
                      id="insp-spacing"
                      value={selectedSection.appearance.spacing}
                      onChange={(e) =>
                        updateLocalSection(selectedSection.id, {
                          appearance: {
                            spacing: e.target.value as SectionAppearance['spacing'],
                          },
                        })
                      }
                    >
                      {SECTION_SPACINGS.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                <FormField label="Button style" htmlFor="insp-btn">
                  <Select
                    id="insp-btn"
                    value={selectedSection.appearance.buttonStyle}
                    onChange={(e) =>
                      updateLocalSection(selectedSection.id, {
                        appearance: {
                          buttonStyle: e.target.value as SectionAppearance['buttonStyle'],
                        },
                      })
                    }
                  >
                    {SECTION_BUTTON_STYLES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <Button
                variant="primary"
                size="md"
                isLoading={saving}
                onClick={() => persistSection(selectedSection)}
                className="w-full"
              >
                Save section
              </Button>
            </>
          ) : (
            <p className="font-label text-label-sm text-slate-gray">
              Select a section from the tree or preview to edit its content and appearance.
            </p>
          )}
        </aside>
      </div>

      <Dialog
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add section"
        description="Choose a validated section type from the GATHER registry."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-s12">
          {SECTION_TYPES.map((type) => {
            const def = SECTION_REGISTRY[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => handleAddSection(type)}
                className="rounded-xl border border-hairline bg-fog-white p-s16 text-left hover:bg-mist-gray transition-colors duration-state-change"
              >
                <p className="font-label text-label-sm font-medium text-ink-black">{def.label}</p>
                <p className="mt-s4 font-label text-label-sm text-slate-gray">{def.description}</p>
              </button>
            );
          })}
        </div>
      </Dialog>
    </div>
  );
}
