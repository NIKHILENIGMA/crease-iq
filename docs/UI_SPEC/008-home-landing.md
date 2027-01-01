# Screen UI & Component Specification (`docs/UI_SPEC/008-home-landing.md`)

> **Screen Number:** `008`  
> **Associated Feature:** `PUBLIC: Home / Landing Page (/)`  
> **Target Surface:** `src/app/page.tsx` (Next.js App Router — Responsive Desktop & Mobile)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `stitch://1c2490791c724f00a3932575a2129397` ([Open in Google Stitch](https://stitch.withgoogle.com/projects/1317096067039505184))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Communicate CreaseIQ's ball-by-ball offline scorer, instant squad invite/claim onboarding, role-restricted privacy, and coach-grade analytics in an editorial sports-tech landing page that converts visitors to `/signup` or `/login` (or `/teams` when already authenticated).
* **Viewport & Breakpoints:** Desktop `1440px` (12-col fluid grid, `max-w-6xl` / `max-w-7xl` container) collapsing cleanly to Mobile `390px` (single-col stack, 3D tilt flattened on `<768px` for readability).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `CreaseIQ` Daylight Chalk (`#FAFAFA`), Pure White (`#FFFFFF`) hairline cards (`#E4E4E7`), and Leather Crimson (`#E11D48`) tokens from [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md).
  * **Top Navigation / Header:** **Transparent** floating 64px header (`bg-transparent`, no bottom border) with CreaseIQ crimson shield mark + wordmark on left, anchor links (`Live Scorer`, `Analytics`, `Privacy`) in center, and `Sign In` + `Start Free` (`#E11D48`) or authenticated avatar dropdown on right.
  * **Main Content Canvas:** `bg-background text-foreground` (`#FAFAFA`) with subtle 1px hairline grid in the hero.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Home["Page Route: / (src/app/page.tsx)"] --> Header["TransparentNavbar (Logo + Anchors + Auth/Avatar)"]
    Home --> Hero["HeroSplitSection (Copy + 3D-Tilted Live Scoreboard Card)"]
    Home --> Invite["InvitationGlimpseSection (Invite/Claim Mockup Left + Copy Right)"]
    Home --> Bento["PlatformBentoGrid (Scorer Keypad, Phase Chart, Privacy, Claim Links)"]
    Home --> Analytics["AnalyticsGlimpseSection (KPI Strip + Run-Rate Worm + Phase Bars)"]
    Home --> CTA["DarkMatchdayCTABanner (#18181B + #E11D48 CTA)"]
    Home --> Footer["MinimalFooter (Copyright + Auth Links)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui` / Tailwind) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| Transparent Navbar | `<LandingNavbar />` | `@/components/ui/button`, `@/components/ui/dropdown-menu`, `@/components/ui/avatar` | `bg-transparent h-16`, `Sign In` ghost + `Start Free` `bg-primary text-primary-foreground` |
| 3D-Tilted Hero Scoreboard | `<HeroScoreboardPreview />` | `@/components/ui/card`, `@/components/ui/badge` | `md:[transform:perspective(1200px)_rotateY(-8deg)_rotateX(4deg)] shadow-lg bg-card border-border rounded-xl`, `font-mono tabular-nums` |
| Invitation Glimpse | `<InvitationGlimpse />` | `@/components/ui/card`, `@/components/ui/badge`, `@/components/ui/button` | 2-col split: Invite Code `CRIQ-8492` (`font-mono`) + claim row left; onboarding copy + check bullets right |
| Platform Architecture Bento | `<PlatformBentoGrid />` | `@/components/ui/card`, `@/components/ui/badge` | 12-col asymmetric Bento (`7/5` + `5/7`): Scorer Keypad, Phase Bars, Privacy Lock, Claim Roster |
| Analytics Glimpse | `<AnalyticsGlimpse />` | `@/components/ui/card` + SVG/Recharts preview | KPI strip (`font-mono`), Over 1–20 Run-Rate Worm, Phase-Wise Breakdown bars |
| Dark CTA Banner | `<MatchdayCtaBanner />` | `@/components/ui/button` | `bg-zinc-900 text-zinc-50 rounded-2xl`, `#E11D48` primary CTA + dark outline secondary |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background text-foreground` (`#FAFAFA` / `#18181B`) | Raised cards: `bg-card text-card-foreground border border-border rounded-xl`
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring`
* **Typography Application:**
  * Hero H1: `font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight` (`Space Grotesk`)
  * Body & Subtitles: `text-sm sm:text-base text-muted-foreground` (`Inter`)
  * Scores, Overs, Codes & KPIs: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Session Hydration State:**
   * While `useSession()` resolves, render a `h-9 w-24` subtle skeleton pill in the navbar right slot to prevent layout shift (`CLS = 0`).
2. **Authenticated User State:**
   * When `session?.user` exists, navbar shows the user `Avatar` dropdown (`My Teams`, `Settings`, `Sign Out`), and Hero/CTA buttons route to `/teams` (`Open Dashboard`).
3. **Error & Fallback State:**
   * Static showcase cards require zero API calls so the landing page never fails to render even offline.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Remove 3D perspective tilt on mobile (`md:[transform:...]`) so the Hero Scoreboard card stacks cleanly full-width.
   * Bento Grid and 2-column splits collapse to single-column vertical stacks with `px-4` outer gutters.
