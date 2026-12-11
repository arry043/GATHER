'use client';

import * as React from 'react';
import type {
  EventDto,
  LandingPageDto,
  LandingPageSectionDto,
  LandingPageTheme,
  SectionAppearance,
} from '@gather/shared';
import { Avatar } from '@/components/ui/avatar';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const BG_CLASSES: Record<SectionAppearance['background'], string> = {
  paper: 'bg-paper-white text-ink-black',
  fog: 'bg-fog-white text-ink-black',
  mist: 'bg-mist-gray text-ink-black',
  peach: 'bg-blush-peach text-sienna-brown',
  ink: 'bg-ink-black text-paper-white',
};

const SPACING_CLASSES: Record<SectionAppearance['spacing'], string> = {
  compact: 'py-s32 sm:py-s40',
  comfortable: 'py-s40 sm:py-s64',
  spacious: 'py-s64 sm:py-s80',
};

function getButtonClass(
  style: SectionAppearance['buttonStyle'],
  bg: SectionAppearance['background'],
  theme: LandingPageTheme,
): string {
  const radius = theme.buttonRadius === 'rounded' ? 'rounded-lg' : 'rounded-full';
  if (bg === 'ink') {
    return cn(
      buttonVariants({ variant: style === 'secondary' ? 'outline' : 'accent', size: 'lg' }),
      radius,
    );
  }
  return cn(buttonVariants({ variant: style, size: 'lg' }), radius);
}

function getHeadingFontClass(theme: LandingPageTheme): string {
  return theme.headingFont === 'sans' ? 'font-body font-medium' : 'font-heading';
}

export interface SectionRendererProps {
  section: LandingPageSectionDto;
  event: EventDto;
  theme: LandingPageTheme;
  isSelected?: boolean;
  onSelect?: () => void;
}

export function SectionRenderer({
  section,
  event,
  theme,
  isSelected = false,
  onSelect,
}: SectionRendererProps) {
  const { content, appearance, type } = section;
  const isCentered = appearance.alignment === 'center';
  const headingFont = getHeadingFontClass(theme);
  const mutedText =
    appearance.background === 'ink'
      ? 'text-smoke-gray'
      : appearance.background === 'peach'
        ? 'text-sienna-brown'
        : 'text-slate-gray';

  const wrapperClass = cn(
    'w-full transition-all duration-state-change',
    BG_CLASSES[appearance.background],
    SPACING_CLASSES[appearance.spacing],
    onSelect ? 'cursor-pointer hover:ring-1 hover:ring-ink-black/30' : '',
    isSelected ? 'ring-2 ring-ink-black' : '',
  );

  const containerClass = cn(
    'max-w-container mx-auto px-s16 sm:px-s32',
    isCentered ? 'text-center flex flex-col items-center' : '',
  );

  const items = content.items ?? [];

  return (
    <section
      id={type.toLowerCase()}
      onClick={onSelect}
      className={wrapperClass}
      aria-label={content.heading ?? type}
    >
      <div className={containerClass}>
        {type === 'HERO' ? (
          <div
            className={cn(
              'flex flex-col gap-s20 max-w-4xl',
              isCentered ? 'items-center mx-auto' : '',
            )}
          >
            {content.eyebrow ? (
              <span className={cn('font-label text-label-sm', mutedText)}>{content.eyebrow}</span>
            ) : null}
            <h1
              className={cn(
                theme.headingFont === 'sans' ? 'font-body font-medium' : 'font-display',
                'text-display-mobile sm:text-heading-lg text-balance',
              )}
            >
              {content.heading || event.title}
            </h1>
            {content.subheading || event.shortDescription ? (
              <p className={cn('font-body text-body max-w-prose', mutedText)}>
                {content.subheading || event.shortDescription}
              </p>
            ) : null}
            <div className={cn('flex flex-wrap gap-s12 pt-s8', isCentered ? 'justify-center' : '')}>
              {content.primaryCtaLabel ? (
                <a
                  href={content.primaryCtaHref || '#cta'}
                  onClick={onSelect ? (e) => e.preventDefault() : undefined}
                  className={getButtonClass(appearance.buttonStyle, appearance.background, theme)}
                >
                  {content.primaryCtaLabel}
                </a>
              ) : null}
              {content.secondaryCtaLabel ? (
                <a
                  href={content.secondaryCtaHref || '#schedule'}
                  onClick={onSelect ? (e) => e.preventDefault() : undefined}
                  className={getButtonClass('secondary', appearance.background, theme)}
                >
                  {content.secondaryCtaLabel}
                </a>
              ) : null}
            </div>
          </div>
        ) : type === 'CTA' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-s24 items-center">
            <div className={cn('lg:col-span-8', isCentered ? 'lg:col-span-12 text-center' : '')}>
              {content.eyebrow ? (
                <span className={cn('font-label text-label-sm block mb-s8', mutedText)}>
                  {content.eyebrow}
                </span>
              ) : null}
              <h2 className={cn(headingFont, 'text-heading-mobile sm:text-heading mb-s12')}>
                {content.heading || 'Reserve your seat'}
              </h2>
              {content.subheading ? (
                <p className={cn('font-body text-body-md', mutedText)}>{content.subheading}</p>
              ) : null}
            </div>
            {content.primaryCtaLabel ? (
              <div
                className={cn(
                  'lg:col-span-4 flex',
                  isCentered ? 'lg:col-span-12 justify-center' : 'lg:justify-end',
                )}
              >
                <a
                  href={content.primaryCtaHref || '#register'}
                  onClick={onSelect ? (e) => e.preventDefault() : undefined}
                  className={getButtonClass(appearance.buttonStyle, appearance.background, theme)}
                >
                  {content.primaryCtaLabel}
                </a>
              </div>
            ) : null}
          </div>
        ) : type === 'FOOTER' ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-s16 pt-s16 border-t border-hairline">
            <span className="font-body text-body-md font-medium">
              {event.organizationName ?? content.heading ?? 'GATHER'}
            </span>
            <p className={cn('font-label text-label-sm', mutedText)}>
              {content.subheading || 'Editorial event management and registration.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-s24 w-full">
            <div className={cn('max-w-2xl', isCentered ? 'mx-auto text-center' : '')}>
              {content.eyebrow ? (
                <span className={cn('font-label text-label-sm block mb-s8', mutedText)}>
                  {content.eyebrow}
                </span>
              ) : null}
              {content.heading ? (
                <h2 className={cn(headingFont, 'text-heading-mobile sm:text-heading mb-s12')}>
                  {content.heading}
                </h2>
              ) : null}
              {content.subheading ? (
                <p className={cn('font-body text-body mb-s8', mutedText)}>{content.subheading}</p>
              ) : null}
              {content.body ? (
                <p className={cn('font-body text-body-md leading-relaxed', mutedText)}>
                  {content.body}
                </p>
              ) : null}
            </div>

            {type === 'VENUE' && (event.venueName || event.venueCity || event.venueAddress) ? (
              <Card variant="outlined" padding="lg" className="text-left">
                <p className="font-body text-body-lg font-medium text-ink-black">
                  {event.venueName ?? 'Event Venue'}
                </p>
                <p className="font-label text-label-sm text-slate-gray mt-s4">
                  {[event.venueAddress, event.venueCity, event.venueCountry]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </Card>
            ) : null}

            {type === 'ONLINE_INFO' && (event.onlinePlatform || event.onlineInstructions) ? (
              <Card variant="outlined" padding="lg" className="text-left">
                <p className="font-body text-body-lg font-medium text-ink-black">
                  {event.onlinePlatform ?? 'Online Stream'}
                </p>
                {event.onlineInstructions ? (
                  <p className="font-label text-label-sm text-slate-gray mt-s4">
                    {event.onlineInstructions}
                  </p>
                ) : null}
              </Card>
            ) : null}

            {type === 'CONTACT' && (content.email || event.contactEmail || content.phone) ? (
              <div className="flex flex-wrap gap-s24 font-label text-label-sm">
                {content.email || event.contactEmail ? (
                  <span>Email: {content.email || event.contactEmail}</span>
                ) : null}
                {content.phone || event.contactPhone ? (
                  <span>Phone: {content.phone || event.contactPhone}</span>
                ) : null}
              </div>
            ) : null}

            {type === 'GALLERY' && event.media && event.media.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-s20">
                {event.media.map((m) => (
                  <div key={m.id} className="rounded-md overflow-hidden border border-hairline">
                    <img
                      src={m.url}
                      alt={m.caption ?? event.title}
                      className="h-48 w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            {items.length > 0 ? (
              <div
                className={cn(
                  'grid gap-s20 text-left w-full',
                  type === 'SCHEDULE' || type === 'FAQ'
                    ? 'grid-cols-1'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
                )}
              >
                {items.map((item) => (
                  <Card
                    key={item.id}
                    variant={appearance.background === 'mist' ? 'outlined' : 'filled'}
                    padding="lg"
                    className="flex flex-col gap-s8"
                  >
                    {type === 'SPEAKERS' ? (
                      <Avatar
                        initials={item.title.slice(0, 2)}
                        size="md"
                        tone="accent"
                        label={item.title}
                      />
                    ) : null}
                    <div className="flex items-baseline justify-between gap-s12">
                      <h3 className="font-body text-body-lg font-medium text-ink-black">
                        {item.title}
                      </h3>
                      {item.meta ? (
                        <span className="font-mono text-mono-sm text-slate-gray tabular-nums shrink-0">
                          {item.meta}
                        </span>
                      ) : null}
                    </div>
                    {item.subtitle ? (
                      <p className="font-label text-label-sm text-slate-gray">{item.subtitle}</p>
                    ) : null}
                    {item.description ? (
                      <p className="font-body text-body-md text-ink-black">{item.description}</p>
                    ) : null}
                  </Card>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

export function LandingPageRenderer({
  landingPage,
  event,
  selectedSectionId,
  onSelectSection,
}: {
  landingPage: LandingPageDto;
  event: EventDto;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
}) {
  const sections = onSelectSection
    ? landingPage.sections
    : landingPage.sections.filter((s) => s.visible);

  return (
    <div className="w-full bg-paper-white text-ink-black">
      {sections.map((section) => {
        if (!section.visible && !onSelectSection) return null;
        return (
          <div
            key={section.id}
            className={!section.visible && onSelectSection ? 'opacity-40' : undefined}
          >
            <SectionRenderer
              section={section}
              event={event}
              theme={landingPage.theme}
              isSelected={selectedSectionId === section.id}
              onSelect={onSelectSection ? () => onSelectSection(section.id) : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
