# vCraft Design System Documentation (`DESIGN.md`)

This plan adds a comprehensive, English-language `DESIGN.md` design system specification at the root of the project, extracted directly from the Stitch exports and active theme configuration. It also confirms that the application already runs on React 19, Vite, and Tailwind CSS v4, so no framework migration is required.

## User Review & Critical Decisions

> [!IMPORTANT] All clarifying questions from Turn 1 have been confirmed and lock the exact scope and format for `DESIGN.md`.

- **Confirmed Language**: English (`DESIGN.md` written entirely in clear, technical English).
- **Confirmed Location**: Project root directory (`/DESIGN.md`).
- **Confirmed Detail Level**: Full token reference covering color palette, typography scale, spacing/radius/elevation, motion timing, button variants, card patterns, badges, form controls, navigation shell, and silk-wave SVG motifs.
- **Stack Verification**: The workspace already uses **React 19 + Vite + Tailwind CSS v4 + TypeScript**. No rewrite or framework conversion is needed.

## 1. Overview & Core Concept

- **What It Does**: Establishes a single, authoritative human- and AI-readable design specification (`DESIGN.md`) documenting every visual rule implemented in the vCraft — Làng lụa Vạn Phúc web application.
- **Target Audience / Persona**: Designers, frontend engineers, and contributors maintaining visual consistency across public exhibition pages, the interactive village map, authentication screens, and role-based portals (Buyer, Artisan, Admin).
- **Key Value**: Eliminates guesswork when adding new pages or components by capturing exact hex values, semantic role mappings, font scales, component anatomy, contrast rules, and domain anti-patterns in one discoverable document.

## 2. User Experience & Visual Design

- **Key Documentation Flows**: A contributor opening `DESIGN.md` moves cleanly from Brand Mood & Visual Philosophy → Color Palette & Contrast Rules → Typography & Tabular Numerals → Spacing, Grid & Radii → Elevation & Motion Tokens → Component Specs (Navigation, Buttons, Cards, Badges, Inputs, Modals, Wave Dividers) → Layout Patterns & E-Commerce Restraint → Tailwind v4 Token Snippet.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Warm Vietnamese heritage editorial blended with luxury direct-to-trade wholesale clarity — serene, tactile, and luminous like woven raw mulberry silk.
  - *Color Palette & Mood*: Dominant raw-silk ivory canvas (`--color-surface: #FAF6F0`) and champagne cream secondary bands (`--color-surface-container-low: #F3ECE1`), anchored by deep indigo silk (`--color-primary: #162A45`) for headings and structural contrast, warm amber gold (`--color-accent: #B87333`) reserved strictly for primary conversion CTAs and active tab underlines, plus soft silk sand hairlines (`--color-outline-variant: #E8DFD1`). Semantic status colors cover Approved/Open (`#15803D` / `#ECFDF5`), Pending (`#B45309` / `#FFFBEB`), Draft (`#57534E` / `#F5F5F4`), and Rejected (`#B91C1C` / `#FEF2F2`).
  - *Typography & Hierarchy*: High-contrast editorial serif `Playfair Display` (Display, Headlines, italic heritage quotes) paired with Vietnamese-optimized neo-grotesque `Be Vietnam Pro` (Titles, Body, Labels, UI controls) and `Red Hat Mono` for batch codes, phone numbers, and dates. Numeric values (prices, MOQ, momme weights, batch IDs) enforce `tabular-nums`.
  - *Component Styling & Layout*: Elevated pearl-white cards (`#FFFFFF`) on warm silk sand hairlines with soft warm-brown ambient shadows, pill-shaped interactive buttons (`rounded-full`), rounded container geometry (`12px`–`32px`), uniform `4:3` image aspect ratios across product/workshop/news grids, and signature flowing SVG silk-wave section transitions.
- **Interactive Feedback & Motion**:
  - State transitions settle within `200ms` (`ease-out`), surface entrances use `300ms` (`cubic-bezier(0.2, 0, 0, 1)`), and exits use `180ms` (`cubic-bezier(0.3, 0, 1, 1)`).
  - Full `prefers-reduced-motion` compliance and visible amber-gold focus rings (`2px solid #B87333`) on interactive controls.
  - Hover micro-interactions use subtle scale on media (`scale-105`) and soft shadow expansion without animating layout geometry.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Keep Existing React 19 + Vite + Tailwind CSS v4 Stack**
  - *Chosen Approach*: Retain the existing runtime setup and explicitly report the current stack details in the final reply.
  - *Why*: The app is already cleanly structured as a modular React + Vite + TypeScript SPA with Tailwind v4 theme variables and passing lint/build checks.
  - *Alternatives Considered*: Re-scaffolding or moving files — rejected because it would introduce unnecessary risk with zero benefit.
- **Decision 2: Comprehensive Token-Complete `DESIGN.md` in English**
  - *Chosen Approach*: Author a structured, token-exact English specification mirroring both the original Stitch design system config (including tokens like `display-lg-mobile`, `label-sm`, and transition timings) and the active Tailwind v4 CSS theme variables.
  - *Why*: Matches the user's confirmed preference, maximizes compatibility with tooling and design handoffs, and captures every subtle token needed to keep future UI additions faithful.
- **Decision 3: Include Concrete Component Recipes & Anti-Patterns**
  - *Chosen Approach*: Document exact class compositions and visual rules for primary/tertiary/outline buttons, product/workshop/news/certificate cards, status badges, split-screen auth shells, pill inputs, modals, and the signature SVG wave transitions — plus alignment notes reflecting luxury/artisanal e-commerce best practices (uniform `4:3` ratios, price baseline alignment, clear contrast scrims).
  - *Why*: Prevents visual drift across pages and keeps the Stitch silk-village identity cohesive.

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌──────────────────────────────────────────────────────────┐
│                 Source of Truth Inputs                   │
│  ┌─────────────────────────┐  ┌───────────────────────┐  │
│  │  Stitch HTML Designs    │  │  Active Theme CSS     │  │
│  │  (Colors, Type, Timing, │  │  (Tailwind v4 @theme  │  │
│  │   Buttons, Cards, SVGs) │  │   & Base Rules)       │  │
│  └────────────┬────────────┘  └───────────┬───────────┘  │
└───────────────┼───────────────────────────┼──────────────┘
                │                           │
                └─────────────┬─────────────┘
                              ▼
              ┌───────────────────────────────┐
              │   Root Specification Doc      │
              │          DESIGN.md            │
              │  • Brand Aesthetic & Mood     │
              │  • Color & Status Tokens      │
              │  • Typography & Motion Scale  │
              │  • Button, Card & Badge Specs │
              │  • Layout & Wave Motifs       │
              │  • Tailwind v4 Token Mapping  │
              └───────────────┬───────────────┘
                              │ guides future UI
                              ▼
              ┌───────────────────────────────┐
              │   Existing React + Vite App   │
              │  (React 19 · Vite · TW v4 ·   │
              │   TypeScript — Unchanged)     │
              └───────────────────────────────┘
```

- **Data Model & State**: No runtime application state or backend data is altered. The deliverable is a standalone documentation artifact synchronized with the existing Tailwind v4 `@theme` tokens and Stitch design configuration.
- **Interactive Component & State Mapping**: Documents every interactive state across existing UI primitives (default, hover, active, disabled, focus-visible, open/pending/verified/rejected badge states, modal overlay scrims, and mobile responsive breakpoints) without altering working application handlers.
- **Verification**: Confirm the root `DESIGN.md` parses cleanly as valid Markdown with complete token parity against the Stitch config and active stylesheet, and run no unnecessary code migrations since React + Vite are already active.
