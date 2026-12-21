# vCraft — Làng lụa Vạn Phúc Design System (`DESIGN.md`)

> Single source of truth for visual tokens, typography, spacing, motion, and component anatomy across **vCraft — Làng lụa Vạn Phúc** (Van Phuc Silk Village Digital Exhibition & B2B Wholesale Platform).
>
> **Origin:** Extracted from the Stitch HTML design exports in `client/design/` and synchronized with the active Tailwind CSS v4 theme in `client/src/index.css`.

---

## 1. Brand Overview, Mood & Stack

### Aesthetic Direction
- **Identity:** Warm Vietnamese heritage editorial blended with luxury direct-to-trade (B2B) wholesale clarity.
- **Mood:** Serene, tactile, luminous, and trustworthy — evoking hand-woven raw mulberry silk draped under soft daylight.
- **Visual Language:** Light warm ivory and champagne surfaces, deep indigo structural contrast, restrained warm-amber conversion accents, uniform `4:3` editorial photography, rounded card geometry (`12px`–`32px`), pill interactive controls (`rounded-full`), and signature flowing SVG silk-wave section dividers.

### Technology Stack (No Migration Required)
The project already runs on a modern React + Vite stack:
- **React** `^19.0.1` & **React DOM** `^19.0.1`
- **Vite** `^8.3.0` (`@vitejs/plugin-react` `^6.1.1`)
- **Tailwind CSS** `^4.3.3` (`@tailwindcss/vite` `^4.3.3`)
- **TypeScript** `^7.0.2`
- **Icons:** `lucide-react` `^0.546.0` (Stitch exports referenced `Material Symbols Outlined`; the live React app uses `lucide-react` with crisp `1.75–2px` strokes for consistent bundling and zero icon font flash).

---

## 2. Color Palette & Contrast System

Additional SVG and map tokens are declared in `client/src/index.css`: `--color-indigo-gradient-mid`, `--color-champagne-gradient-mid`, `--color-map-paper`, `--color-map-water`, and `--color-map-road`. Shadow color tokens use the `--color-shadow-*` prefix there. Components reference these variables instead of embedding color values.

### Core Brand & Surface Tokens

| Token Name | CSS Variable | Hex | Role & Usage |
| :--- | :--- | :--- | :--- |
| **Raw Silk Ivory** | `--color-raw-silk-ivory` / `--color-surface` | `#FAF6F0` | Primary page canvas background, sticky header backdrop (`/95` + blur), wave bottom fill. |
| **Champagne Cream** | `--color-champagne-cream` / `--color-surface-container-low` | `#F3ECE1` | Secondary alternating section bands, footer body, catalog banner, logged-in user pill, hover background for tertiary buttons. |
| **Surface Elevated** | `--color-surface-elevated` | `#FFFFFF` | Cards, popups, modals, form inputs, tertiary white buttons, pagination controls. |
| **Deep Indigo Silk** | `--color-deep-indigo-silk` / `--color-primary` | `#162A45` | Display & headline typography, hero background, auth left-panel scrim, primary structural buttons, footer wave accent. |
| **Warm Amber Gold** | `--color-warm-amber-gold` / `--color-accent` | `#B87333` | **Strictly reserved** for primary conversion CTAs, active nav underline, notification count badge, focus-visible ring, and active toggle state. |
| **Soft Silk Sand** | `--color-soft-silk-sand` / `--color-surface-container` / `--color-outline-variant` | `#E8DFD1` | Default hairline borders (`1px`), dividers, card frames, neutral input outlines. |

### Extended Semantic & Contrast Tokens

| Token Name | CSS Variable | Hex | Pairing / Contrast Notes |
| :--- | :--- | :--- | :--- |
| **On Primary** | `--color-on-primary` | `#FFFFFF` | Text and icons over `#162A45` Deep Indigo Silk. |
| **Primary Container** | `--color-primary-container` | `#E8EEF7` | Soft indigo tint for category chips, active mobile nav item, neutral info badges. |
| **On Primary Container** | `--color-on-primary-container` | `#162A45` | High-contrast indigo text on `#E8EEF7`. |
| **On Accent** | `--color-on-accent` | `#1B1B1B` | Dark ink used inside `#B87333` Warm Amber Gold buttons and count badges for WCAG legibility. |
| **Accent Container** | `--color-accent-container` | `#FDF3E7` | Soft warm cream highlight background for featured/editorial tags. |
| **On Accent Container** | `--color-on-accent-container` | `#7A4512` | Rich burnished amber text on `#FDF3E7` or white hover links. |
| **On Surface** | `--color-on-surface` | `#1B1917` | Primary body copy and form input text on ivory/cream/white. |
| **On Surface Muted** | `--color-on-surface-muted` | `#57534E` | Secondary descriptions, metadata, breadcrumb inactive links, footer details. |
| **Outline** | `--color-outline` | `#8B7D6B` | Stronger structural border when extra definition is needed beyond `--color-outline-variant`. |

### Semantic Status Colors

| State | Foreground Token | Hex | Background Token | Hex | Extra Text Token | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Approved / Open / Verified** | `--color-status-approved` | `#15803D` | `--color-status-approved-bg` | `#ECFDF5` | `--color-on-status-approved`: `#FFFFFF` | Open workshops, verified batches, approved RFQs/certificates. |
| **Pending / Review** | `--color-status-pending` | `#B45309` | `--color-status-pending-bg` | `#FFFBEB` | `--color-status-pending-text`: `#92400E` | Awaiting review, pending quotation replies, draft submissions under check. |
| **Draft / Closed / Neutral** | `--color-status-draft` | `#57534E` | `--color-status-draft-bg` | `#F5F5F4` | — | Unpublished drafts, archived records, inactive states. |
| **Rejected / Error / Destructive** | `--color-status-rejected` | `#B91C1C` | `--color-status-rejected-bg` | `#FEF2F2` | — | Validation errors, rejected listings, logout hover accent. |

### Hero & Overlay Scrim Gradients
- **Hero Right-Bleed Photo Scrim:** `bg-gradient-to-r from-primary via-primary/70 to-transparent` paired with draped silk SVG gradients:
  - `indigoSilk`: `#162A45` (0.98) → `#1F3B61` (0.92) → `#162A45` (0.75)
  - `champagneSilk`: `#F3ECE1` (0.95) → `#E8D8C0` (0.88) → `#B87333` (0.45)
- **Auth Split-Screen Scrim:** `bg-gradient-to-br from-primary/90 via-primary/70 to-primary/85` over photography at `opacity-85`.
- **Modal Backdrop Scrim:** Deep indigo or neutral dark translucent overlay (`bg-primary/45` or `bg-on-surface/50` with optional `backdrop-blur-xs`).

---

## 3. Typography Scale & Font Pairing

### Font Families
Loaded via Google Fonts in `/index.html`:
- **Display & Headline (`--font-display`, `--font-headline`):** `"Playfair Display", Georgia, serif` — Weights `400`, `600`, `700`, plus `italic 400 / 600` for editorial emphasis and artisan heritage quotes.
- **UI, Title, Body & Labels (`--font-title`, `--font-body`, `--font-label`):** `"Be Vietnam Pro", system-ui, sans-serif` — Weights `400`, `500`, `600`, `700` (optimized for Vietnamese diacritics).
- **Monospace (`--font-mono`):** `"Red Hat Mono", ui-monospace, monospace` — Weight `500` for production batch codes, certificate IDs, dates, notification counts, and phone numbers.

### Type Scale Table

| Token | Font Family | Size | Line Height | Letter Spacing | Weight | Tailwind Utility / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | Playfair Display | `44px` (`2.75rem`) | `54px` (`3.375rem`) | `-0.5px` | `700` | Hero headlines (`text-display-lg`). |
| `display-lg-mobile` | Playfair Display | `32px` (`2rem`) | `40px` (`2.5rem`) | `-0.25px` | `700` | Stitch mobile hero scale; use `text-3xl sm:text-display-lg` or `text-4xl sm:text-display-lg` in Tailwind v4. |
| `headline-lg` | Playfair Display | `32px` (`2rem`) | `42px` (`2.625rem`) | `-0.25px` | `600` | Major section headings & auth quotes (`text-headline-lg`). |
| `headline-md` | Playfair Display | `24px` (`1.5rem`) | `32px` (`2rem`) | `0px` | `600` | Brand wordmark (`vCraft`), sub-section headings (`text-headline-md`). |
| `headline-sm` | Playfair Display | `20px` (`1.25rem`) | `28px` (`1.75rem`) | `0px` | `600` | Modal titles, featured card headings (`text-headline-sm`). |
| `title-md` | Be Vietnam Pro | `16px` (`1rem`) | `24px` (`1.5rem`) | `0px` | `600` | Card titles, panel titles (`text-title-md font-semibold`). |
| `body-lg` | Be Vietnam Pro | `16px` (`1rem`) | `26px` (`1.625rem`) | `0px` | `400` | Hero lead copy, auth subcopy, long-form article lead. |
| `body-md` | Be Vietnam Pro | `14px` (`0.875rem`) | `22px` (`1.375rem`) | `0px` | `400` | Standard UI copy, card descriptions, footer items. |
| `label-lg` | Be Vietnam Pro | `14px` (`0.875rem`) | `20px` (`1.25rem`) | `0px` | `500` | Navigation links, buttons, section links (`text-label-lg font-medium`). |
| `label-md` | Be Vietnam Pro | `12px` (`0.75rem`) | `16px` (`1rem`) | `0.2px` | `500` | Breadcrumbs, micro-labels, metadata chips, secondary action buttons. |
| `label-sm` | Be Vietnam Pro | `12px` (`0.75rem`) | `16px` (`1rem`) | `0.3px` | `600` | Stitch uppercase/compact badges and status tags. |
| `mono-sm` | Red Hat Mono | `12px` (`0.75rem`) | `16px` (`1rem`) | `0.2px` | `500` | Batch codes (e.g., `VP-2026-014`), certificate hashes, SKUs. |

> **Implementation Note:** In `client/src/index.css`, Tailwind v4 `@theme` declares `--text-*` tokens for `display-lg`, `headline-lg/md/sm`, `title-md`, `body-lg/md`, `label-lg/md`, and `mono-sm`. `display-lg-mobile` and `label-sm` originate from the Stitch Tailwind config and can be added to `@theme` whenever dedicated utilities are needed.

### Typography Rules
- Always apply `tabular-nums` to **prices (VND), MOQ quantities, momme weights, phone numbers, notification counts, map coordinates, and dates**.
- Apply `text-balance` to hero/editorial display headings and `text-pretty` to lead paragraphs.
- Keep prose columns comfortable with `max-w-prose` (`~65ch`).
- **Vietnamese Diacritic Protection:** Avoid overly tight `leading-none` or negative line heights on `Playfair Display` headings containing stacked Vietnamese accents (e.g., `ắ`, `ộ`, `ử`, `ể`). Use the defined `line-height` ratios (`1.22`–`1.35`).

---

## 4. Spacing, Layout Grid & Border Radius

### Spacing Scale

| Token | Value | Typical Usage |
| :--- | :--- | :--- |
| `gutter-xs` | `4px` | Icon-to-text micro gaps, tight footer line stacks. |
| `gutter-sm` | `8px` | Button groups, header auth actions, badge clusters, form helper text. |
| `gutter-md` | `16px` | Inner card padding stacks, CTA rows, standard input spacing. |
| `gutter-lg` | `24px` | Grid column gaps (`gap-gutter-lg`), card content padding, header outer gap. |
| `gutter-xl` | `32px` | Page horizontal padding (`px-4 sm:px-gutter-xl`), desktop nav link spacing, section header-to-grid gap. |
| `page-margin` | `32px` | Stitch desktop outer page margin alias (maps to `px-gutter-xl`). |
| `section` | `56px` | Vertical bottom padding for primary landing/catalog sections (`pb-section`). |

### Container & Grid Geometry
- **Max Content Width:** `max-w-[1440px] mx-auto px-4 sm:px-gutter-xl`
- **Header Height:** Fixed `h-16` (`64px`), `sticky top-0 z-30`.
- **Common Grids:**
  - **Featured Products:** `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch`
  - **Catalog with Filters:** Sidebar filter column + `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg`
  - **Workshops & News:** `grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch`
  - **Footer Columns:** `grid-cols-1 md:grid-cols-12 gap-gutter-xl` (`5 / 4 / 3` split)
  - **Authentication Shell:** `min-h-screen grid-cols-1 lg:grid-cols-2` (`50%` silk visual panel / `50%` ivory form surface)

### Border Radius Scale

| Token | Value | Usage |
| :--- | :--- | :--- |
| `sm` | `8px` | Small inline chips, nested media frames, table cell highlights. |
| `DEFAULT` | `12px` (`rounded-xl`) | Form inputs, textareas, mobile nav items, filter panels, map legends. |
| `md` | `16px` (`rounded-2xl`) | Standard product, workshop, news, and certificate cards. |
| `lg` | `24px` (`rounded-3xl`) | Featured hero article cards, modal dialogs, map popup containers. |
| `xl` | `32px` | Showcase hero containers and promotional callout banners. |
| `full` | `9999px` (`rounded-full`) | All buttons, status/category badges, pill search bars, avatars, pagination pills, icon buttons. |

---

## 5. Elevation & Warm Shadow System

vCraft never uses harsh pure-black drop shadows. Shadows are tinted with warm silk brown (`rgba(139, 107, 74, ...)`), warm amber (`rgba(184, 115, 51, ...)`), or deep indigo (`rgba(22, 42, 69, ...)`).

| Elevation Level | CSS Shadow Value | Usage |
| :--- | :--- | :--- |
| **Flat / Hairline** | `none` + `1px solid #E8DFD1` | Inputs, secondary containers, champagne cream sections. |
| **Card Default** | `0 10px 30px -10px rgba(139, 107, 74, 0.08)` | Product, workshop, news, and certificate cards at rest. |
| **Card Hover** | `0 18px 36px -12px rgba(139, 107, 74, 0.16)` | Interactive card hover lift (paired with `transition-shadow duration-200`). |
| **Search / Pill Input** | `0 6px 20px -8px rgba(139, 107, 74, 0.12)` | Floating pill search bars inside champagne banners. |
| **Primary CTA (Header / Compact)** | `0 6px 18px -4px rgba(184, 115, 51, 0.35)` | Header `Đăng ký` and compact amber action pills. |
| **Primary CTA (Hero / Large)** | `0 10px 24px -6px rgba(184, 115, 51, 0.45)` | Hero primary conversion button and modal submit button. |
| **Map Popup / Overlay Dialog** | `0 18px 40px -12px rgba(22, 42, 69, 0.22)` | Interactive village map popups, floating drawers, confirmation modals. |

---

## 6. Motion, Transitions & Accessibility

### Stitch Motion Tokens

| Token | Duration | Delay | Timing Function | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `state-change` | `200ms` | `0ms` | `ease-out` | Button color/opacity, nav underline, card shadow expansion, border focus. |
| `surface-enter` | `300ms` | `0ms` | `cubic-bezier(0.2, 0, 0, 1)` | Modal, drawer, dropdown, and toast appearance. |
| `surface-exit` | `180ms` | `0ms` | `cubic-bezier(0.3, 0, 1, 1)` | Dismissal of overlays, drawers, and popups. |

> **Implementation Note:** Current components use Tailwind's built-in `duration-200`. Extend `@theme` with `--transition-duration-state-change`, `--transition-duration-surface-enter`, etc., if referencing these named utilities directly.

### Focus & Reduced Motion Rules
- **Keyboard Focus Ring:** Global `focus-visible` outline of `2px solid var(--color-accent)` (`#B87333`) with `outline-offset: 2px` on `button`, `a`, `input`, `select`, `textarea`, and `input[type="checkbox"]`.
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)`, all animation/transition durations collapse to `0.01ms`, iteration count to `1`, and `scroll-behavior` reverts to `auto`.
- **Image Hover Micro-interaction:** Subtle `group-hover:scale-105` inside `overflow-hidden` media frames; never animate card layout dimensions (`width`, `height`, `padding`).

---

## 7. Component Specifications & Class Recipes

### 7.1 Top Navigation Bar (`Header`)
- **Surface:** `sticky top-0 z-30 bg-raw-silk-ivory/95 backdrop-blur-sm border-b border-soft-silk-sand`
- **Inner Frame:** `max-w-[1440px] mx-auto px-4 sm:px-gutter-xl h-16 flex items-center justify-between gap-4 lg:gap-gutter-lg`
- **Brand Lockup:** `vCraft` (`font-display text-headline-md font-semibold text-primary`) + vertical rule (`border-l border-soft-silk-sand pl-2.5`) + `Làng lụa Vạn Phúc` (`font-body text-body-md text-on-surface-muted`).
- **Nav Links (Desktop `lg:flex`):** Full-height (`h-full`) flex items with bottom `border-b-2`:
  - **Active:** `border-accent text-primary font-label text-label-lg font-medium` (`aria-current="page"`)
  - **Default:** `border-transparent text-on-surface-muted hover:text-primary transition-colors duration-200`
- **Authenticated Right Cluster:**
  - Notification icon button (`w-10 h-10 rounded-full bg-surface-elevated border border-soft-silk-sand hover:border-accent`) with amber unread pill (`min-w-4 h-4 rounded-full bg-accent text-on-accent font-mono text-[11px] tabular-nums`).
  - User account pill (`pl-1.5 pr-4 py-1.5 rounded-full bg-champagne-cream border border-soft-silk-sand hover:border-accent`) containing monogram avatar (`w-7 h-7 rounded-full bg-primary text-on-primary text-xs`), truncated display name, and subtle role chip (`bg-surface-elevated text-on-accent-container border border-soft-silk-sand`).
  - Logout pill (`px-3.5 py-2 rounded-full bg-surface-elevated text-on-surface-muted hover:text-status-rejected border border-soft-silk-sand`).
- **Mobile (`< lg`):** Hamburger circular icon button opening a vertical dropdown panel (`bg-surface-elevated border-b border-soft-silk-sand`).

### 7.2 Curved Footer (`Footer`)
- **Top Silk-Wave Transition:** Full-width SVG (`viewBox="0 0 1440 72"`, `h-14`, `bg-surface`) layering a deep indigo wave (`#162A45`) tucked behind a champagne cream foreground wave (`#F3ECE1`).
- **Body:** `bg-champagne-cream text-on-surface` with `12`-column grid (`5` brand/contact details · `4` village navigation links · `3` portal links).

### 7.3 Buttons (`rounded-full`, `whitespace-nowrap`)

| Variant | Class Recipe | Usage |
| :--- | :--- | :--- |
| **Primary (Amber CTA)** | `inline-flex items-center justify-center gap-2 px-6 py-2 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium hover:opacity-90 transition-opacity duration-200 shadow-[0_6px_18px_-4px_rgba(184,115,51,0.35)]` | Register, Submit RFQ, Confirm Order, Save Changes. Use `px-7 py-3` and `shadow-[0_10px_24px_-6px_rgba(184,115,51,0.45)]` for hero CTAs. |
| **Secondary (Deep Indigo)** | `inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg font-medium hover:bg-primary/90 transition-colors duration-200` | High-authority secondary actions on light surfaces (e.g., Portal submit, Verify Batch, Apply Filter). |
| **Tertiary (White Pill)** | `px-5 py-2 rounded-full bg-surface-elevated text-primary border border-soft-silk-sand font-label text-label-lg font-medium hover:bg-champagne-cream transition-colors duration-200` | Login button, secondary light-surface actions, Cancel buttons. |
| **Ghost on Dark Hero** | `inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-surface-elevated/15 border border-on-primary/35 text-on-primary font-label text-label-lg font-medium hover:bg-surface-elevated/25 transition-colors duration-200` | Secondary CTA over Deep Indigo hero scrims (e.g., "Xem bản đồ làng nghề"). |
| **Indigo Outline** | `px-5 py-2 rounded-full border border-primary/30 text-primary font-label text-label-lg font-medium hover:bg-primary-container transition-colors duration-200` | Secondary inline navigation (e.g., View Workshop, Download Spec). |
| **Icon Circle Button** | `inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-elevated border border-soft-silk-sand text-primary hover:border-accent transition-colors duration-200` | Notifications, Mobile Menu, Map Zoom (`+`/`-`), Close modal. |

### 7.4 Cards

All grid cards use `h-full flex flex-col` so siblings maintain equal height, and footer price/action lines use `mt-auto` for strict horizontal baseline alignment.

- **Product Card (`4:3`):**
  - Container: `bg-surface-elevated rounded-2xl border border-soft-silk-sand overflow-hidden flex flex-col h-full shadow-[0_10px_30px_-10px_rgba(139,107,74,0.08)] hover:shadow-[0_18px_36px_-12px_rgba(139,107,74,0.16)] transition-shadow duration-200`
  - Media frame: `aspect-[4/3] overflow-hidden bg-champagne-cream` with `object-cover` and subtle `group-hover:scale-105 transition-transform duration-300`.
  - Body: `p-5 flex flex-col flex-1 gap-2` — single badge (`self-start`), `title-md font-semibold text-primary line-clamp-2`, muted workshop line (`label-md text-on-surface-muted`), bottom row (`mt-auto pt-3 border-t border-soft-silk-sand/70 flex items-baseline justify-between`) with VND price (`font-semibold text-primary tabular-nums`) and MOQ label.
- **Workshop Card:** Same elevated container and `aspect-[4/3]` media frame; pairs master artisan name, address line (`MapPin`), specialization tags, and status chip (Open / Appointment Only).
- **News & Event Card:** Same elevated container with `aspect-[4/3]` image, date stamp (`Clock` + `tabular-nums`), category badge, serif/sans headline, concise excerpt (`line-clamp-2`), and text CTA pinned to `mt-auto`.
- **Featured Hero Article Card:** `rounded-3xl bg-surface-elevated border border-soft-silk-sand overflow-hidden grid grid-cols-1 lg:grid-cols-12` (`7` image column / `5` editorial copy column).
- **Certificate / Traceability Card:** Elevated card bordered in `#E8DFD1` with verified `#ECFDF5` / `#15803D` seal, `font-mono text-mono-sm` batch ID, workshop link, weave specs, and date stamps.
- **Interactive Map Popup:** `rounded-3xl bg-surface-elevated border border-soft-silk-sand p-4 shadow-[0_18px_40px_-12px_rgba(22,42,69,0.22)]` with workshop thumbnail, open status badge, address, and direct CTA to `/xuong-lua`.

### 7.5 Badges & Status Chips
Always compact, single-line (`whitespace-nowrap`), `rounded-full px-3 py-1 font-label text-label-md font-medium`:
- **Accent / Featured:** `bg-accent-container text-on-accent-container`
- **Primary / Category:** `bg-primary-container text-on-primary-container`
- **Approved / Open / Verified:** `bg-status-approved-bg text-status-approved`
- **Pending / Under Review:** `bg-status-pending-bg text-status-pending-text`
- **Draft / Inactive:** `bg-status-draft-bg text-status-draft`
- **Rejected / Error:** `bg-status-rejected-bg text-status-rejected`
- **On-Dark Hero Eyebrow:** `bg-surface-elevated/15 border border-on-primary/25 text-on-primary` (with amber `✦` mark)

### 7.6 Form Controls & Inputs
- **Pill Search Input:** `pl-11 pr-5 py-2.5 rounded-full border border-soft-silk-sand bg-surface-elevated font-body text-body-md text-on-surface shadow-[0_6px_20px_-8px_rgba(139,107,74,0.12)] focus:border-primary` (with left-aligned `lucide-react` `Search` icon at `left-4 top-1/2 -translate-y-1/2`).
- **Standard Text / Email / Password Input & Select:** `w-full px-4 py-2.5 rounded-xl border border-soft-silk-sand bg-surface-elevated font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary`. Password fields include an inline trailing show/hide eye icon button.
- **Textarea:** Same rounded-xl surface with `min-h-[110px] resize-y`.
- **Checkbox:** Native accessible input accented to `#162A45` or `#B87333` with global amber `focus-visible` ring.
- **Toggle Switch:** Rounded-full track (`bg-soft-silk-sand` off / `bg-accent` on) with white circular thumb.

### 7.7 Modals, Toasts & Pagination
- **Modals:** Centered dialog `rounded-3xl bg-surface-elevated border border-soft-silk-sand shadow-[0_18px_40px_-12px_rgba(22,42,69,0.22)]` with clear heading (`headline-sm`), dismiss `X` button, and footer action bar (`Tertiary` Cancel + `Primary` Confirm).
- **Toast Banner:** Non-blocking floating notification anchored safely clear of the sticky header, styled with semantic status border/icon and `surface-enter` timing.
- **Pagination:** Row of circular/pill controls (`min-w-10 h-10 rounded-full`): active page `bg-primary text-on-primary`, inactive `bg-surface-elevated border border-soft-silk-sand text-primary hover:bg-champagne-cream`.

### 7.8 Signature Split-Screen Auth Shell (`AuthSplitShell`)
- **Layout:** `min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-surface`.
- **Left Panel (`hidden lg:flex`):** Full-bleed craft photography + deep indigo gradient scrim + curved SVG right edge (`viewBox="0 0 120 1024"`, `fill="#FAF6F0"`) seamlessly flowing into the form panel. Contains brand lockup, role badge, italic `Playfair Display` heritage quote, subcopy, and village location footnote.
- **Right Panel:** Centered `max-w-xl` form stack on `#FAF6F0` Raw Silk Ivory canvas (with compact brand header shown below `lg`).

---

## 8. Page Layout Patterns & Responsive Breakpoints

| Breakpoint | Range | Layout Behavior |
| :--- | :--- | :--- |
| **Mobile** | `< 640px` (`default`) | Single-column card stacks, compact brand mark (`vCraft` only), hamburger nav drawer, `px-4` page gutters. |
| **Tablet** | `640px – 1023px` (`sm`/`md`) | 2-column product/workshop grids, subtitle revealed beside wordmark, pill register button visible in header. |
| **Desktop** | `1024px – 1439px` (`lg`/`xl`) | Full inline nav bar, 50/50 split auth screen, 4-column featured product row, sidebar + 3-column catalog grid. |
| **Wide** | `≥ 1440px` | Inner content locked to `max-w-[1440px]` centered; full-bleed hero, champagne bands, and SVG silk waves stretch edge-to-edge. |

**Exception — Full-Bleed Village Map (`/ban-do`):** Renders without the shared `Footer` so the interactive map canvas, search filter strip, and workshop popup cards own the full viewport height.

---

## 9. E-Commerce Restraint & Visual Integrity Rules

1. **Zero Visual Clutter:** Never stack multiple competing badges on top of product photos or apply random pastel colors outside the defined token set.
2. **Uniform Aspect Ratios:** Keep all product, workshop, and news grid thumbnails locked to `aspect-[4/3]` with `object-cover` so rows align cleanly across every viewport.
3. **Price & Baseline Alignment:** Use `flex-col h-full` cards with `mt-auto` price/CTA footers and `tabular-nums` on every currency figure.
4. **Image Resilience:** Render remote images through `SilkImage` with `referrerPolicy="no-referrer"`, a local generated fallback asset, and a clean warm-gradient fallback icon if loading fails.
5. **Contrast First:** Never place light text directly over bright silk photos without an explicit gradient scrim; always pair `#B87333` amber button fills with dark `#1B1B1B` ink (`--color-on-accent`).
6. **Zero Dead Controls:** Every nav link, filter chip, CTA button, and map pin must resolve to a real route, state update, or feedback dialog. Do not use `window.alert` or `window.open`.
7. **Warm Surface Consistency:** Keep background transitions alternating cleanly between `#FAF6F0` (Raw Silk Ivory), `#F3ECE1` (Champagne Cream), and `#162A45` (Deep Indigo Silk hero bands) connected via organic SVG wave curves.

---

## 10. Tailwind CSS v4 `@theme` Reference

This mirrors the active `client/src/index.css` configuration. Comments mark additional Stitch tokens that are documented above and optional to register if needed as named utilities.

```css
@import "tailwindcss";

@theme {
  /* Core Brand & Surfaces */
  --color-raw-silk-ivory: #FAF6F0;
  --color-champagne-cream: #F3ECE1;
  --color-surface-elevated: #FFFFFF;
  --color-deep-indigo-silk: #162A45;
  --color-warm-amber-gold: #B87333;
  --color-soft-silk-sand: #E8DFD1;

  /* Semantic Roles */
  --color-primary: #162A45;
  --color-on-primary: #FFFFFF;
  --color-primary-container: #E8EEF7;
  --color-on-primary-container: #162A45;

  --color-accent: #B87333;
  --color-on-accent: #1B1B1B;
  --color-accent-container: #FDF3E7;
  --color-on-accent-container: #7A4512;

  --color-surface: #FAF6F0;
  --color-surface-container-low: #F3ECE1;
  --color-surface-container: #E8DFD1;
  --color-on-surface: #1B1917;
  --color-on-surface-muted: #57534E;

  --color-outline: #8B7D6B;
  --color-outline-variant: #E8DFD1;

  /* Semantic Status */
  --color-status-approved: #15803D;
  --color-status-approved-bg: #ECFDF5;
  --color-on-status-approved: #FFFFFF;

  --color-status-pending: #B45309;
  --color-status-pending-bg: #FFFBEB;
  --color-status-pending-text: #92400E;

  --color-status-draft: #57534E;
  --color-status-draft-bg: #F5F5F4;

  --color-status-rejected: #B91C1C;
  --color-status-rejected-bg: #FEF2F2;

  /* Typography */
  --font-display: "Playfair Display", Georgia, serif;
  --font-headline: "Playfair Display", Georgia, serif;
  --font-title: "Be Vietnam Pro", system-ui, sans-serif;
  --font-body: "Be Vietnam Pro", system-ui, sans-serif;
  --font-label: "Be Vietnam Pro", system-ui, sans-serif;
  --font-mono: "Red Hat Mono", ui-monospace, monospace;

  /* Spacing */
  --spacing-gutter-xs: 4px;
  --spacing-gutter-sm: 8px;
  --spacing-gutter-md: 16px;
  --spacing-gutter-lg: 24px;
  --spacing-gutter-xl: 32px;
  --spacing-section: 56px;
  /* Optional Stitch alias: --spacing-page-margin: 32px; */

  /* Type Scale */
  --text-display-lg: 2.75rem;
  --text-display-lg--line-height: 3.375rem;
  --text-display-lg--letter-spacing: -0.5px;

  /* Optional Stitch mobile display token:
  --text-display-lg-mobile: 2rem;
  --text-display-lg-mobile--line-height: 2.5rem;
  --text-display-lg-mobile--letter-spacing: -0.25px;
  */

  --text-headline-lg: 2rem;
  --text-headline-lg--line-height: 2.625rem;
  --text-headline-lg--letter-spacing: -0.25px;

  --text-headline-md: 1.5rem;
  --text-headline-md--line-height: 2rem;

  --text-headline-sm: 1.25rem;
  --text-headline-sm--line-height: 1.75rem;

  --text-title-md: 1rem;
  --text-title-md--line-height: 1.5rem;

  --text-body-lg: 1rem;
  --text-body-lg--line-height: 1.625rem;

  --text-body-md: 0.875rem;
  --text-body-md--line-height: 1.375rem;

  --text-label-lg: 0.875rem;
  --text-label-lg--line-height: 1.25rem;

  --text-label-md: 0.75rem;
  --text-label-md--line-height: 1rem;
  --text-label-md--letter-spacing: 0.2px;

  /* Optional Stitch compact badge label token:
  --text-label-sm: 0.75rem;
  --text-label-sm--line-height: 1rem;
  --text-label-sm--letter-spacing: 0.3px;
  */

  --text-mono-sm: 0.75rem;
  --text-mono-sm--line-height: 1rem;
  --text-mono-sm--letter-spacing: 0.2px;

  /* Optional Stitch Motion Timing Tokens:
  --ease-state-change: ease-out;
  --ease-surface-enter: cubic-bezier(0.2, 0, 0, 1);
  --ease-surface-exit: cubic-bezier(0.3, 0, 1, 1);
  */
}
```
