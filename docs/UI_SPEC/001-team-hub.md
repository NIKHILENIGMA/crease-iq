# Screen UI & Component Specification (`docs/UI_SPEC/001-team-hub.md`)

> **Screen Number:** `001`  
> **Associated Feature:** `FEAT-01: Multi-Team Setup, Onboarding & Team Roles`  
> **Target Surface:** `src/app/(dashboard)/teams/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `ed5a2a5de12b4d0dbdc87b5ff13c9b7a` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/1449d7cd27d646cc8d3378d116798bb7:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Provide authenticated Coaches, Scorers, and Players with a unified Team Hub displaying squad telemetry KPIs, role-filtered team cards, and a single-action entry point into each team's matches.
* **Viewport & Breakpoints:** Desktop `1440px` (fixed `256px` left sidebar + 3-column team grid) collapsing to Tablet `768px` (2-column grid) and Mobile `390px` (single-column stack + collapsible sidebar drawer / bottom nav).
* **Cross-Screen Layout Continuity (Shared Shell — Anchor Screen `001`):**
  * **Primary Navigation Shell (`SharedAppShell`):** Fixed `256px` left sidebar (`bg-card border-r border-border`) with CreaseIQ crimson seam logo + *"Matchday Ops"* tag, primary links (`Teams`, `Matches`, `Live Scorer`, `Analytics`), compact *"Join Team by Code"* sidebar widget, and bottom user profile card (`Name`, `Role` badge, Sign Out).
  * **Top Header:** No horizontal topbar on desktop; mobile `< 768px` renders a compact `56px` header with menu drawer trigger and CreaseIQ logo.
  * **Main Content Canvas:** `bg-background` (`#FAFAFA`), `p-6 md:p-7 space-y-6`, full-width fluid container (`max-w-7xl`).

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams"] --> Shell["SharedAppShell (@/components/layout/app-shell)"]
    Shell --> Sidebar["AppSidebar (256px fixed left nav + Join Code + User Card)"]
    Shell --> Main["MainCanvas (bg-background)"]
    Main --> Header["PageHeader ('Team Hub' + '+ Create Team' CTA)"]
    Main --> KpiRow["CricketKpiStrip (4-col summary cards)"]
    Main --> FilterBar["TeamFilterToolbar (Search + Segmented Role Tabs)"]
    Main --> TeamGrid["TeamCardGrid (3-col responsive grid)"]
    TeamGrid --> TeamCard["TeamCard (Crest + Role Pill + 3-col Inset Stats + Form + Single 'Matches →' CTA)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Left 256px Sidebar** | `<AppSidebar />` | `@/components/ui/button`, `@/components/ui/input` | `w-64 bg-card border-r border-border`; active link `bg-accent text-accent-foreground border-l-2 border-primary` |
| **Page Header CTA** | `<CreateTeamDialog />` | `@/components/ui/button`, `@/components/ui/dialog` | `bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg` |
| **4-Card Cricket KPI Strip** | `<CricketKpiStrip />` | `@/components/ui/card` | `grid grid-cols-2 lg:grid-cols-4 gap-4`; numbers in `font-mono tabular-nums font-bold` |
| **Search & Role Filter Bar** | `<TeamFilterToolbar />` | `@/components/ui/input`, `@/components/ui/tabs` | Segmented tabs in `bg-muted p-1 rounded-lg`; active tab `bg-card shadow-xs text-foreground` |
| **Team Card** | `<TeamCard />` | `@/components/ui/card`, `@/components/ui/badge`, `@/components/ui/dropdown-menu` | `bg-card border border-border rounded-xl p-5`; `•••` menu holds secondary links (*Roster*, *Analytics*) |
| **Inset 3-Col Stat Box** | `<TeamCardStats />` | Custom layout (`div`) | `bg-background border border-border/60 rounded-lg grid grid-cols-3 divide-x divide-border`; `font-mono` values |
| **Single Card Footer CTA** | `<Link className={buttonVariants(...)}>` | `@/components/ui/button` (`buttonVariants`) | Single `Matches →` button per card (`w-full justify-between` or primary crimson for active team) |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background text-foreground` (`#FAFAFA` / `#18181B`) | Cards & Sidebar: `bg-card text-card-foreground border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground` (`#E11D48` / `#FFFFFF`) reserved for `+ Create Team`, active sidebar indicator, and primary `Matches →` CTA.
* **Typography Application:**
  * Page & Card Titles: `font-heading font-bold tracking-tight` (`Space Grotesk`)
  * Body, Filters & Subtitles: `font-sans text-sm` (`Inter`)
  * KPI Numbers, Players/Matches/Win% & Form Pills: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render 4 KPI card skeletons (`h-24 rounded-xl bg-muted animate-pulse`) and 3 Team Card skeletons (`h-64 rounded-xl bg-muted animate-pulse`) matching the exact grid geometry.
2. **Empty / Zero-Data State:**
   * When user has 0 teams (or filter yields 0 matches), render a centered `bg-card border border-dashed border-border rounded-xl p-10 text-center` card with cricket seam icon, *"No teams yet — create a squad or paste an invite code"* copy, and `+ Create Team` primary CTA.
3. **Error & Validation State:**
   * Inline form validation (`text-destructive text-xs`) for team creation & invite code inputs; API fetch errors display a `border-destructive/30 bg-destructive/5` alert banner with a `Retry` button.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Fixed `256px` sidebar collapses into a slide-over `Sheet` triggered from a `56px` mobile topbar; KPI strip stacks `2x2`; filter toolbar stacks vertically; team cards stack in a single column (`grid-cols-1`).
