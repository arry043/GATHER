import { z } from 'zod';

export const LANDING_PAGE_TEMPLATES = ['EDITORIAL', 'CONFERENCE', 'CREATIVE'] as const;
export type LandingPageTemplate = (typeof LANDING_PAGE_TEMPLATES)[number];

export const SECTION_TYPES = [
  'HERO',
  'OVERVIEW',
  'ABOUT',
  'SPEAKERS',
  'SCHEDULE',
  'VENUE',
  'ONLINE_INFO',
  'SPONSORS',
  'GALLERY',
  'FAQ',
  'CONTACT',
  'CTA',
  'FOOTER',
] as const;
export type LandingPageSectionType = (typeof SECTION_TYPES)[number];

export const SECTION_BACKGROUNDS = ['paper', 'fog', 'mist', 'peach', 'ink'] as const;
export const SECTION_ALIGNMENTS = ['left', 'center'] as const;
export const SECTION_SPACINGS = ['compact', 'comfortable', 'spacious'] as const;
export const SECTION_BUTTON_STYLES = ['primary', 'secondary', 'accent'] as const;
export const SECTION_LAYOUT_VARIANTS = ['default', 'split', 'grid'] as const;

export const sectionAppearanceSchema = z.object({
  background: z.enum(SECTION_BACKGROUNDS).default('paper'),
  alignment: z.enum(SECTION_ALIGNMENTS).default('left'),
  spacing: z.enum(SECTION_SPACINGS).default('comfortable'),
  buttonStyle: z.enum(SECTION_BUTTON_STYLES).default('primary'),
  layoutVariant: z.enum(SECTION_LAYOUT_VARIANTS).default('default'),
});

export type SectionAppearance = z.infer<typeof sectionAppearanceSchema>;

export const landingPageThemeSchema = z.object({
  headingFont: z.enum(['serif', 'sans']).default('serif'),
  accentTone: z.enum(['peach', 'ink']).default('peach'),
  buttonRadius: z.enum(['pill', 'rounded']).default('pill'),
});

export type LandingPageTheme = z.infer<typeof landingPageThemeSchema>;

export const sectionItemSchema = z.object({
  id: z.string().min(1).max(60),
  title: z.string().trim().max(160),
  subtitle: z.string().trim().max(240).optional(),
  description: z.string().trim().max(1000).optional(),
  meta: z.string().trim().max(120).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const sectionContentSchema = z.object({
  eyebrow: z.string().trim().max(100).optional(),
  heading: z.string().trim().max(200).optional(),
  subheading: z.string().trim().max(500).optional(),
  body: z.string().trim().max(3000).optional(),
  primaryCtaLabel: z.string().trim().max(80).optional(),
  primaryCtaHref: z.string().trim().max(200).optional(),
  secondaryCtaLabel: z.string().trim().max(80).optional(),
  secondaryCtaHref: z.string().trim().max(200).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
  imagePosition: z.enum(['top', 'right', 'left', 'background']).optional(),
  email: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  items: z.array(sectionItemSchema).max(24).optional(),
});

export type SectionContent = z.infer<typeof sectionContentSchema>;

export interface LandingPageSectionDto {
  id: string;
  landingPageId: string;
  type: LandingPageSectionType;
  order: number;
  visible: boolean;
  content: SectionContent;
  appearance: SectionAppearance;
  createdAt: string;
  updatedAt: string;
}

export interface LandingPageDto {
  id: string;
  eventId: string;
  organizationId: string;
  template: LandingPageTemplate;
  theme: LandingPageTheme;
  sections: LandingPageSectionDto[];
  createdAt: string;
  updatedAt: string;
}

export const updateLandingPageSchema = z.object({
  template: z.enum(LANDING_PAGE_TEMPLATES).optional(),
  applyTemplatePreset: z.boolean().optional(),
  theme: landingPageThemeSchema.optional(),
});

export const createSectionSchema = z.object({
  type: z.enum(SECTION_TYPES),
  visible: z.boolean().optional(),
  content: sectionContentSchema.optional(),
  appearance: sectionAppearanceSchema.optional(),
});

export const updateSectionSchema = z.object({
  visible: z.boolean().optional(),
  content: sectionContentSchema.optional(),
  appearance: sectionAppearanceSchema.optional(),
});

export const reorderSectionsSchema = z.object({
  sectionIds: z.array(z.string().uuid()).min(1),
});

export type UpdateLandingPageInput = z.infer<typeof updateLandingPageSchema>;
export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type ReorderSectionsInput = z.infer<typeof reorderSectionsSchema>;

export interface SectionDefinition {
  type: LandingPageSectionType;
  label: string;
  description: string;
  defaultContent: SectionContent;
  defaultAppearance: SectionAppearance;
}

export const SECTION_REGISTRY: Record<LandingPageSectionType, SectionDefinition> = {
  HERO: {
    type: 'HERO',
    label: 'Hero / Event Header',
    description: 'Primary event title, date/venue eyebrow, summary, and registration CTA.',
    defaultContent: {
      eyebrow: 'Upcoming Event',
      heading: 'Event Title',
      subheading: 'Join builders, researchers, and organizers for a focused gathering.',
      primaryCtaLabel: 'Register now',
      primaryCtaHref: '#register',
      secondaryCtaLabel: 'Explore schedule',
      secondaryCtaHref: '#schedule',
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'center',
      spacing: 'spacious',
      buttonStyle: 'primary',
      layoutVariant: 'default',
    },
  },
  OVERVIEW: {
    type: 'OVERVIEW',
    label: 'Event Overview',
    description: 'Key metrics and format highlights at a glance.',
    defaultContent: {
      eyebrow: 'Overview',
      heading: 'What to expect',
      items: [
        { id: 'ov-1', title: '24 Sessions', description: 'Curated talks and hands-on workshops.' },
        { id: 'ov-2', title: 'Instant Pass', description: 'Digital registration confirmation.' },
      ],
    },
    defaultAppearance: {
      background: 'fog',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'grid',
    },
  },
  ABOUT: {
    type: 'ABOUT',
    label: 'About the Event',
    description: 'Editorial narrative describing the event mission and audience.',
    defaultContent: {
      eyebrow: 'About the event',
      heading: 'Built for practitioners, not hype.',
      body: 'Every session is reviewed for clarity, practical depth, and open discussion.',
    },
    defaultAppearance: {
      background: 'fog',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'split',
    },
  },
  SPEAKERS: {
    type: 'SPEAKERS',
    label: 'Speakers',
    description: 'Featured speakers with roles and organizations.',
    defaultContent: {
      eyebrow: 'Speakers',
      heading: 'Featured voices',
      items: [
        { id: 'sp-1', title: 'Dr. Aris Thorne', subtitle: 'Principal Systems Architect' },
        { id: 'sp-2', title: 'Nadia Reyes', subtitle: 'Director of Engineering' },
        { id: 'sp-3', title: 'Kenji Takahashi', subtitle: 'Professor of AI Safety' },
      ],
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'grid',
    },
  },
  SCHEDULE: {
    type: 'SCHEDULE',
    label: 'Agenda / Schedule',
    description: 'Session timeline with times, titles, and tracks.',
    defaultContent: {
      eyebrow: 'Schedule',
      heading: 'Day one agenda',
      items: [
        { id: 'sc-1', title: 'Opening Keynote', meta: '09:30 AM', description: 'Main Hall' },
        {
          id: 'sc-2',
          title: 'Systems Architecture Panel',
          meta: '11:00 AM',
          description: 'Track A',
        },
      ],
    },
    defaultAppearance: {
      background: 'fog',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'default',
    },
  },
  VENUE: {
    type: 'VENUE',
    label: 'Venue & Location',
    description: 'Physical venue details, address, and directions.',
    defaultContent: {
      eyebrow: 'Venue',
      heading: 'Where we meet',
      body: 'Check-in doors open 45 minutes before the opening keynote.',
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'secondary',
      layoutVariant: 'split',
    },
  },
  ONLINE_INFO: {
    type: 'ONLINE_INFO',
    label: 'Online Event Info',
    description: 'Livestream platform and joining instructions for remote attendees.',
    defaultContent: {
      eyebrow: 'Online Access',
      heading: 'Join from anywhere',
      body: 'Registered attendees receive the verified stream link prior to kickoff.',
    },
    defaultAppearance: {
      background: 'mist',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'default',
    },
  },
  SPONSORS: {
    type: 'SPONSORS',
    label: 'Sponsors',
    description: 'Supporting partners and community sponsors.',
    defaultContent: {
      eyebrow: 'Partners',
      heading: 'Supported by',
      items: [
        { id: 'sn-1', title: 'Open Compute Foundation', subtitle: 'Lead Partner' },
        { id: 'sn-2', title: 'Northstar Labs', subtitle: 'Community Sponsor' },
      ],
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'center',
      spacing: 'compact',
      buttonStyle: 'secondary',
      layoutVariant: 'grid',
    },
  },
  GALLERY: {
    type: 'GALLERY',
    label: 'Gallery',
    description: 'Curated event photos and visual highlights.',
    defaultContent: {
      eyebrow: 'Gallery',
      heading: 'Moments from past editions',
      items: [],
    },
    defaultAppearance: {
      background: 'fog',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'grid',
    },
  },
  FAQ: {
    type: 'FAQ',
    label: 'FAQ',
    description: 'Frequently asked questions for attendees.',
    defaultContent: {
      eyebrow: 'FAQ',
      heading: 'Common questions',
      items: [
        {
          id: 'fq-1',
          title: 'How do I receive my pass?',
          description: 'Confirmation details are delivered immediately after registration.',
        },
        {
          id: 'fq-2',
          title: 'Can I update my registration details?',
          description: 'Contact the organizer using the support email listed below.',
        },
      ],
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'default',
    },
  },
  CONTACT: {
    type: 'CONTACT',
    label: 'Contact Information',
    description: 'Organizer contact email and support details.',
    defaultContent: {
      eyebrow: 'Contact',
      heading: 'Questions for the organizers?',
      body: 'Reach out to our team for accessibility requests, press, or group passes.',
    },
    defaultAppearance: {
      background: 'fog',
      alignment: 'left',
      spacing: 'compact',
      buttonStyle: 'secondary',
      layoutVariant: 'default',
    },
  },
  CTA: {
    type: 'CTA',
    label: 'Call to Action',
    description: 'High-emphasis registration banner.',
    defaultContent: {
      eyebrow: 'Registration',
      heading: 'Reserve your seat today.',
      subheading: 'Limited capacity available across all tracks.',
      primaryCtaLabel: 'Register now',
      primaryCtaHref: '#register',
    },
    defaultAppearance: {
      background: 'peach',
      alignment: 'left',
      spacing: 'comfortable',
      buttonStyle: 'primary',
      layoutVariant: 'split',
    },
  },
  FOOTER: {
    type: 'FOOTER',
    label: 'Footer',
    description: 'Clean event footer with organizer attribution.',
    defaultContent: {
      heading: 'Hosted on GATHER',
      subheading: 'Editorial event management and registration.',
    },
    defaultAppearance: {
      background: 'paper',
      alignment: 'left',
      spacing: 'compact',
      buttonStyle: 'secondary',
      layoutVariant: 'default',
    },
  },
};

export const TEMPLATE_PRESETS: Record<
  LandingPageTemplate,
  {
    name: string;
    description: string;
    theme: LandingPageTheme;
    sections: LandingPageSectionType[];
  }
> = {
  EDITORIAL: {
    name: 'Editorial',
    description: 'Warm paper serif headlines with generous breathing room and a single peach CTA.',
    theme: { headingFont: 'serif', accentTone: 'peach', buttonRadius: 'pill' },
    sections: ['HERO', 'ABOUT', 'SPEAKERS', 'SCHEDULE', 'VENUE', 'FAQ', 'CTA', 'FOOTER'],
  },
  CONFERENCE: {
    name: 'Conference',
    description:
      'Structured multi-track conference layout with overview metrics, speakers, and sponsors.',
    theme: { headingFont: 'serif', accentTone: 'ink', buttonRadius: 'pill' },
    sections: ['HERO', 'OVERVIEW', 'SPEAKERS', 'SCHEDULE', 'SPONSORS', 'VENUE', 'CTA', 'FOOTER'],
  },
  CREATIVE: {
    name: 'Creative',
    description: 'Visual showcase layout highlighting story, gallery, and community Q&A.',
    theme: { headingFont: 'serif', accentTone: 'peach', buttonRadius: 'rounded' },
    sections: ['HERO', 'ABOUT', 'GALLERY', 'SCHEDULE', 'CONTACT', 'CTA', 'FOOTER'],
  },
};
