# Brand Design Specification (`docs/BRAND_DESIGN.md`)

> **Status:** `🟢 APPROVED`  
> **Last Updated:** `2026-12-23`  
> **Visual Approver:** Developer / User  
> **Stitch Workspace Link:** `projects/1317096067039505184` (*CreaseIQ — Light Theme Comparison Board*, Option B)

---

## 1. Brand DNA & Identity Roots

* **Brand Archetype:** Bold Matchday Broadcast & High-Contrast Sports Telemetry
* **Unique Identity & Visual Vibe:** Crisp daylight legibility engineered for outdoor cricket grounds and focused coaching analytics—pairing clean chalk surfaces with leather-crimson matchday energy, 1px hairline borders, and tabular monospace telemetry.
* **Target Actor Surfaces:**
  * **Coach (Admin):** Mobile-First Web App + Desktop Analytics Dashboard
  * **Scorer:** Mobile-First Web App (Installable PWA, one-thumb outdoor scoring)
  * **Player (Default):** Mobile-First Web App (live team scores & personal stats)
* **Visual Metaphors & Motifs:**
  * **Leather Crimson Seam (`#E11D48`):** Primary action energy, live match indicators, and wicket highlights.
  * **Daylight Chalk (`#FAFAFA` / `#FFFFFF`):** Glare-free, high-contrast surfaces for bright outdoor sunlight.
  * **Scoreboard Tabular Precision (`JetBrains Mono`):** Fixed-width numerals for runs, wickets, overs (`17.2 ov`), strike rates, and economy rates.

---

## 2. Color Architecture & Palette Strategy

### 2.1 Palette Strategy
* **Color Scheme Type:** Tri-Color Broadcast Light (Neutral Chalk Base + Leather Crimson Primary + Amber/Green Semantic Accents)
* **The 60-30-10 Distribution:**
  * **60% Dominant Canvas:** `#FAFAFA` (Daylight Chalk) — root page canvas, negative space, layout wrappers.
  * **30% Structural Hierarchy:** `#FFFFFF` (Pure White) raised cards with `#E4E4E7` 1px hairline borders, `#F4F4F5` secondary pills/table headers, and `#18181B` primary ink.
  * **10% Intentional Accent:** `#E11D48` (Crimson Seam) — primary CTA buttons, active navigation indicators, live badges, and key highlights.

### 2.2 Semantic Color Token Matrix (Light & Dark Modes)

| Semantic Token | Light Mode (Hex / OKLCH) | Dark Mode Fallback (Hex / OKLCH) | Role & Usage Boundary |
| :--- | :--- | :--- | :--- |
| `background` (60%) | `#FAFAFA` / `oklch(0.985 0 0)` | `#09090B` / `oklch(0.141 0.005 285.823)` | Root page canvas |
| `foreground` | `#18181B` / `oklch(0.141 0.005 285.823)` | `#FAFAFA` / `oklch(0.985 0 0)` | Primary body copy & headings |
| `card` (30%) | `#FFFFFF` / `oklch(1 0 0)` | `#18181B` / `oklch(0.21 0.006 285.885)` | Raised container & panel surfaces |
| `card-foreground` | `#18181B` / `oklch(0.141 0.005 285.823)` | `#FAFAFA` / `oklch(0.985 0 0)` | Text on card surfaces |
| `primary` (10% Accent) | `#E11D48` / `oklch(0.586 0.233 17.585)` | `#F43F5E` / `oklch(0.645 0.246 16.439)` | Primary CTA buttons, active tabs, live indicators |
| `primary-foreground` | `#FFFFFF` / `oklch(1 0 0)` | `#FFFFFF` / `oklch(1 0 0)` | Text/icons inside primary CTA |
| `secondary` (30%) | `#F4F4F5` / `oklch(0.967 0.001 286.375)` | `#27272A` / `oklch(0.274 0.006 286.033)` | Secondary buttons, filter pills, inactive tabs |
| `secondary-foreground` | `#18181B` / `oklch(0.21 0.006 285.885)` | `#FAFAFA` / `oklch(0.985 0 0)` | Text on secondary surfaces |
| `accent` | `#FFF1F2` / `oklch(0.969 0.015 12.422)` | `#4C0519` / `oklch(0.27 0.09 12.4)` | Subtle crimson tint for active row/pill hover |
| `accent-foreground` | `#BE123C` / `oklch(0.514 0.222 16.935)` | `#FFE4E6` / `oklch(0.94 0.03 12.4)` | Text on accent-tinted surfaces |
| `muted` | `#F4F4F5` / `oklch(0.967 0.001 286.375)` | `#27272A` / `oklch(0.274 0.006 286.033)` | Skeletons, disabled backgrounds |
| `muted-foreground` | `#71717A` / `oklch(0.552 0.016 285.938)` | `#A1A1AA` / `oklch(0.705 0.015 286.067)` | Subtitles, timestamps, helper text |
| `border` | `#E4E4E7` / `oklch(0.92 0.004 286.32)` | `#27272A` / `oklch(1 0 0 / 10%)` | 1px card strokes, dividers |
| `input` | `#E4E4E7` / `oklch(0.92 0.004 286.32)` | `#27272A` / `oklch(1 0 0 / 15%)` | Form input borders |
| `ring` | `#E11D48` / `oklch(0.586 0.233 17.585)` | `#F43F5E` / `oklch(0.645 0.246 16.439)` | Keyboard focus ring (`focus-visible`) |
| `destructive` | `#DC2626` / `oklch(0.577 0.245 27.325)` | `#EF4444` / `oklch(0.704 0.191 22.216)` | End/abandon match, delete actions, wicket alerts |
| `success` | `#16A34A` / `oklch(0.627 0.194 149.214)` | `#22C55E` / `oklch(0.723 0.219 149.579)` | Synced badge, won match, positive form delta |
| `warning` | `#F59E0B` / `oklch(0.769 0.188 70.08)` | `#FBBF24` / `oklch(0.828 0.189 84.429)` | Offline queue pending, boundary/extra chips |

---

## 3. Typography & Font System

* **Heading Font (`--font-heading`):** `Space Grotesk` — geometric sports broadcast personality for page titles, match headers, and section headings.
* **Body Font (`--font-sans`):** `Inter` — crisp, neutral legibility for forms, player names, tables, and coaching notes.
* **Monospace / Data Font (`--font-mono`):** `JetBrains Mono` — mandatory with `tabular-nums` for live scores (`148/4`), overs (`17.2`), strike rates (`176.2`), economy rates, and ball-by-ball chips.
* **Font Loading Strategy:** `next/font/google` in `src/app/layout.tsx` (`Space_Grotesk`, `Inter`, `JetBrains_Mono`).

### 3.1 Type Scale & Hierarchy

| Level | Desktop / Mobile Size | Weight | Line Height | Letter Spacing | Usage Context |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `40px / 32px` | `700` (Bold) | `1.1` | `-0.02em` | Live Score hero (`148/4`) |
| **H1** | `30px / 24px` | `700` (Bold) | `1.2` | `-0.015em` | Page-level headers |
| **H2** | `22px / 18px` | `600` (SemiBold) | `1.25` | `-0.01em` | Section headers |
| **H3** | `16px / 15px` | `600` (SemiBold) | `1.35` | `0` | Card & modal titles |
| **Body** | `14px / 14px` | `400` (Regular) | `1.5` | `0` | Default UI text, forms, tables |
| **Small / Micro** | `12px / 11px` | `500` (Medium) | `1.4` | `+0.02em` | Badges, captions, table headers |

---

## 4. Theme Preference & Surface Geometry

* **Default Theme Mode:** `Crisp Light` (Daylight-first for outdoor ground visibility; `.dark` fallback tokens preserved)
* **Corner Radius (`--radius`):** `0.5rem` (`8px` standard controls & cards; `9999px` pill badges and ball chips)
* **Border Treatment:** `1px solid` hairline (`#E4E4E7`)
* **Elevation & Shadow Strategy:** Flat border-first with subtle `shadow-xs` (`0 1px 2px rgba(24, 24, 27, 0.04)`) on raised cards
* **Layout Density:** Comfortable on mobile scorer (minimum `48px` tap targets for run/extra buttons), Compact on desktop analytics tables

---

## 5. Dev Workspace Token Blueprint (For `slice` & `implement`)

*Note: `designer` NEVER edits code files directly. The `implement` skill applies these exact tokens into `src/app/globals.css` and `src/app/layout.tsx` during execution.*

```css
/* Target: src/app/globals.css (Tailwind v4 + shadcn/ui compatible) */
:root {
  --background: oklch(0.985 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.141 0.005 285.823);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.141 0.005 285.823);
  --primary: oklch(0.586 0.233 17.585);
  --primary-foreground: oklch(1 0 0);
  --secondary: oklch(0.967 0.001 286.375);
  --secondary-foreground: oklch(0.21 0.006 285.885);
  --muted: oklch(0.967 0.001 286.375);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --accent: oklch(0.969 0.015 12.422);
  --accent-foreground: oklch(0.514 0.222 16.935);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.92 0.004 286.32);
  --input: oklch(0.92 0.004 286.32);
  --ring: oklch(0.586 0.233 17.585);
  --chart-1: oklch(0.586 0.233 17.585);
  --chart-2: oklch(0.769 0.188 70.08);
  --chart-3: oklch(0.627 0.194 149.214);
  --chart-4: oklch(0.552 0.016 285.938);
  --chart-5: oklch(0.21 0.006 285.885);
  --radius: 0.5rem;
}

.dark {
  --background: oklch(0.141 0.005 285.823);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.21 0.006 285.885);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.21 0.006 285.885);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.645 0.246 16.439);
  --primary-foreground: oklch(1 0 0);
  --secondary: oklch(0.274 0.006 286.033);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.274 0.006 286.033);
  --muted-foreground: oklch(0.705 0.015 286.067);
  --accent: oklch(0.27 0.09 12.4);
  --accent-foreground: oklch(0.94 0.03 12.4);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.645 0.246 16.439);
}
```

---

## 6. Design Principles, Anti-Slop Rules & Decision Log

1. **Accent Restraint (10% Cap):** Crimson `#E11D48` is reserved strictly for primary CTAs, active tabs, live indicators, and key highlights—never used as a full-page or full-card background.
2. **State Completeness:** Every screen in `docs/UI_SPEC/` must define Loading Skeleton, Empty State, Error State, and Mobile Responsive rules before implementation.
3. **Accessibility Floor:** Minimum WCAG AA contrast (`4.5:1` normal text, `3:1` large text) and visible `:focus-visible` rings on all interactive elements.
4. **Tabular Telemetry:** All scores, overs, strike rates, economy rates, and ball counts must use `font-mono tabular-nums`.
5. **User Decisions Recorded:**
   * **2026-12-23:** Selected **Option B — Crimson Seam & Daylight Chalk** (Light-first theme) from the Stitch Light-Mode UI Theme Comparison Board (`projects/1317096067039505184` / `a24a99f18b5e43fbb60bd71e8a9790d0`).

---

## 7. Visual Anchors & Approved Stitch Screen Registry

*Before designing any new screen on Stitch, the agent MUST inspect existing rows in this registry to maintain layout and navigation consistency across pages.*

* **External Inspiration / Reference URLs:** Stitch Theme Comparison Board (`projects/1317096067039505184` / `a24a99f18b5e43fbb60bd71e8a9790d0`, Option B)
* **Stitch Project ID:** `projects/1317096067039505184`

| Screen # | Feature ID | Screen Name | Stitch Screen ID | UI Spec File (`docs/UI_SPEC/`) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `000` | `BRAND` | `Light-Mode Theme Board (Option B)` | `a24a99f18b5e43fbb60bd71e8a9790d0` | `docs/BRAND_DESIGN.md` | `🟢 APPROVED` |
| `001` | `FEAT-01` | `Team Hub & Sidebar Shell (/teams)` | `ed5a2a5de12b4d0dbdc87b5ff13c9b7a` | [`docs/UI_SPEC/001-team-hub.md`](./UI_SPEC/001-team-hub.md) | `🟢 APPROVED` |
| `002` | `FEAT-01` | `Squad Roster & Team Invites (/teams/[teamId]/roster)` | `e17ed816e9c04e36a6445df699993904` | [`docs/UI_SPEC/002-squad-roster.md`](./UI_SPEC/002-squad-roster.md) | `🟢 APPROVED` |
| `003` | `FEAT-02` | `Team Matches List (/teams/[teamId]/matches)` | `0d003545817c4b0e9bf8926677998575` | [`docs/UI_SPEC/003-matches-list.md`](./UI_SPEC/003-matches-list.md) | `🟢 APPROVED` |
| `004` | `FEAT-02` | `Create Match 3-Step Wizard Dialog (/teams/[teamId]/matches)` | `f95d6524b03145aaae10ee4453ce2af1` | [`docs/UI_SPEC/004-match-setup.md`](./UI_SPEC/004-match-setup.md) | `🟢 APPROVED` |
| `005` | `FEAT-03` | `Mobile Live Ball-by-Ball Scorer (/teams/[teamId]/matches/[matchId]/score)` | `ff8bdb1a774e4f57acbcac8050173504` | [`docs/UI_SPEC/005-live-scorer.md`](./UI_SPEC/005-live-scorer.md) | `🟢 APPROVED` |
| `006` | `FEAT-04` | `Live Match Scoreboard & Scorecard (/teams/[teamId]/matches/[matchId])` | `a8550adb75b4c3aaf6a7ae521645387` | [`docs/UI_SPEC/006-live-scoreboard.md`](./UI_SPEC/006-live-scoreboard.md) | `🟢 APPROVED` |
| `007` | `FEAT-05` | `Cricket Analytics Dashboard (/teams/[teamId]/analytics)` | `35b8f1b1d8a54ec983bf36f2ace7ab63` | [`docs/UI_SPEC/007-analytics-dashboard.md`](./UI_SPEC/007-analytics-dashboard.md) | `🟢 APPROVED` |
| `008` | `PUBLIC` | `Home / Landing Page (/)` | `1c2490791c724f00a3932575a2129397` | [`docs/UI_SPEC/008-home-landing.md`](./UI_SPEC/008-home-landing.md) | `🟢 APPROVED` |
| `009` | `FEAT-01` | `Login Page (/login)` | `e0a4b5bad4f24c74a82d33b96b1c9c54` | [`docs/UI_SPEC/009-auth-login.md`](./UI_SPEC/009-auth-login.md) | `🟢 APPROVED` |
| `010` | `FEAT-01` | `Signup Page (/signup)` | `a6b0822f770c4329bede192f38dee57a` | [`docs/UI_SPEC/010-auth-signup.md`](./UI_SPEC/010-auth-signup.md) | `🟢 APPROVED` |
