---
name: "GATHER — Editorial Event SaaS"
description: "Editorial minimalism on warm paper white with Ink Black typography, regular-weight Source Serif 4 display headlines, and restrained Blush Peach accents."
---

## Overview

GATHER applies an editorial, magazine-spread aesthetic to event management and registration SaaS. Built on the Steep style reference, it pairs generous Paper White (`#ffffff`) and Fog White (`#fafafb`) breathing room with regular-weight serif headlines (`Source Serif 4`, substituting for Signifier) and crisp sans-serif UI (`Inter`, substituting for Söhne). Color is rationed to Ink Black (`#17191c`) for primary actions and typography, cool monochrome grays for hierarchy, and a single Blush Peach (`#fbe1d1`) + Sienna Brown (`#5d2a1a`) pair for rare editorial highlights and gestural chart strokes.

Marketing pages feel spacious and editorial, with floating product artifacts around oversized regular-weight serif headlines. Authenticated organization and admin dashboards preserve the exact same warm-paper palette, 24px card geometry, pill-shaped buttons, and hairline borders while prioritizing clear navigation, scannable tables, and intuitive no-code builder workflows.

## Colors

The system is 97% achromatic. Ink Black (`#17191c`) is the only dark surface and primary CTA fill. Blush Peach (`#fbe1d1`) is used at most once per page for editorial emphasis, paired exclusively with Sienna Brown (`#5d2a1a`) ink. Never introduce arbitrary blue, green, purple, or decorative gradients.

```yaml
colors:
  ink-black: "#17191c"
  paper-white: "#ffffff"
  mist-gray: "#f2f2f3"
  fog-white: "#fafafb"
  slate-gray: "#6c707a"
  ash-gray: "#6b6b6d"
  smoke-gray: "#a3a6af"
  blush-peach: "#fbe1d1"
  sienna-brown: "#5d2a1a"
  hairline: "#ececec"
  light:
    primary: "#17191c"
    on-primary: "#ffffff"
    surface: "#ffffff"
    on-surface: "#17191c"
    surface-container: "#f2f2f3"
    on-surface-container: "#17191c"
    surface-container-low: "#fafafb"
    accent: "#fbe1d1"
    on-accent: "#5d2a1a"
    outline: "#ececec"
```

## Typography

**Source Serif 4** (substituting for Signifier) is used exclusively for display and H1/H2 headlines at weight `400` across every scale—never bold. **Inter** (substituting for Söhne) handles all UI, navigation, body copy, and data tables, using fine weight steps (`400`, `500`) and tight negative tracking at larger sizes. **Source Code Pro** is used for registration IDs and monospace tokens.

```yaml
typography:
  display:
    fontFamily: "Source Serif 4"
    fontSize: 90px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: -2.25px
  display-mobile:
    fontFamily: "Source Serif 4"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: -0.5px
  heading-lg:
    fontFamily: "Source Serif 4"
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: -0.96px
  heading-lg-mobile:
    fontFamily: "Source Serif 4"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: -0.4px
  heading:
    fontFamily: "Source Serif 4"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: -0.66px
  heading-mobile:
    fontFamily: "Source Serif 4"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: -0.3px
  heading-sm:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: -0.23px
  subheading:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: -0.16px
  body-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: 0px
  body:
    fontFamily: "Inter"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0px
  caption:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0px
```

## Layout & Spacing

Marketing pages center within a `1200px` max-width container with `80px` vertical section gaps, alternating between Paper White (`#ffffff`) and Fog White (`#fafafb`) bands. Authenticated dashboards and no-code builders use a persistent left sidebar (`240px`) on desktop, collapsible on tablet and mobile, with comfortable `20px` card padding and `24px` grid gutters built on a strict `4px` base unit.

```yaml
spacing:
  s4: 4px
  s8: 8px
  s12: 12px
  s16: 16px
  s20: 20px
  s24: 24px
  s28: 28px
  s32: 32px
  s40: 40px
  s64: 64px
  s80: 80px
  s96: 96px
  s124: 124px
  s128: 128px
  s160: 160px
```

## Elevation & Depth

Surfaces rely on tonal separation (`#ffffff` vs `#f2f2f3` vs `#fafafb`) and hairline borders (`#ececec` or `rgba(4,23,43,0.05)`) rather than heavy drop shadows. Neutral Cards (`#f2f2f3`) and Accent Peach Cards (`#fbe1d1`) have zero shadow. Only floating product artifacts, modals, and popovers carry subtle, low-opacity elevation (`0 0 0 1px rgba(4,23,43,0.05), 0 20px 25px -5px rgba(0,0,0,0.1)`).

## Shapes

Two structural radii define the system: `9999px` pill geometry on all buttons, badges, and avatars, and `24px` on content cards. Inputs use `16px`, elevated floating artifacts use `20px`, and embedded images use `12px`.

```yaml
rounded:
  sm: 4px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, quiet, and functional. State transitions on buttons and links complete in `100ms`, while drawers and modals enter smoothly over `220ms` with deceleration easing. Nothing loops or animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, plain-spoken, and free of buzzwords ("Reimagine", "Elevate", "Seamlessly"). Use sentence case for headings and labels, verb-driven labels for primary actions ("Create event", "Publish page", "Export CSV"), and inline arrow suffixes (`Learn more →`) for low-emphasis text links. All numbers, dates, and registration metrics use tabular numerals.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
