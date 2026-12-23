# Screen UI & Component Specification (`docs/UI_SPEC/003-matches-list.md`)

> **Screen Number:** `003`  
> **Associated Feature:** `FEAT-02: Match Setup & Flexible Format Configuration`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/matches/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `0d003545817c4b0e9bf8926677998575` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/4fd8fe3388f74ecbaf46b7b9bb033315:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Display all team matches (`LIVE`, `SCHEDULED`, `COMPLETED`) with instant status filtering, search, live score summaries, and role-aware actions (*Score Live*, *Start Match*, *View Scoreboard/Scorecard*).
* **Viewport & Breakpoints:** Desktop `1440px` (`256px` left sidebar + full-width match cards stack) collapsing to Mobile `390px` (compact `56px` topbar + stacked match cards).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `SharedAppShell` from [`docs/UI_SPEC/001-team-hub.md`](./001-team-hub.md) (`256px` fixed left sidebar with 4 global items: `Teams`, `Matches` active, `Live Scorer`, `Analytics`).
  * **Main Content Canvas:** `bg-background` (`#FAFAFA`), `p-6 md:p-7 space-y-6`, `max-w-7xl`.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams/[teamId]/matches"] --> Shell["SharedAppShell (@/components/layout/app-shell)"]
    Shell --> Sidebar["AppSidebar (Teams, Matches active, Live Scorer, Analytics)"]
    Shell --> Main["MainCanvas (bg-background)"]
    Main --> Header["PageHeader ('Mumbai Strikers / Matches' + '+ Create Match' CTA)"]
    Main --> FilterBar["MatchFilterToolbar (Search + Status segmented tabs)"]
    Main --> MatchList["MatchCardList"]
    MatchList --> MatchCard["MatchCard (Status Badge + Format Pill + Teams + Inset Score Strip + Action CTAs)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Breadcrumb & Header** | `<MatchesPageHeader />` | `@/components/ui/button` | `+ Create Match` CTA (`bg-primary text-primary-foreground`, Coach-only) |
| **Filter Toolbar** | `<MatchFilterToolbar />` | `@/components/ui/input`, `@/components/ui/tabs` | Segmented tabs: `All`, `Live`, `Scheduled`, `Completed` in `bg-muted p-1 rounded-lg` |
| **Match Card** | `<MatchCard />` | `@/components/ui/card`, `@/components/ui/badge` | `bg-card border border-border rounded-xl p-5`; subtle `border-l-4 border-l-primary` on `LIVE` cards |
| **Status & Format Pills** | `<MatchStatusBadge />` | `@/components/ui/badge` | `LIVE` (`bg-primary/10 text-primary`), `SCHEDULED` (`bg-amber-500/10 text-amber-700`), `COMPLETED` (`bg-emerald-600/10 text-emerald-700`) |
| **Inset Score Strip** | `<MatchScoreSummary />` | Custom layout (`div`) | `bg-background border border-border/60 rounded-lg px-4 py-2.5 font-mono tabular-nums` |
| **Card Action Buttons** | `<MatchCardActions />` | `@/components/ui/button` | `Score Live` (`bg-primary text-primary-foreground`), `Start Match` / `View Scoreboard` (`variant="outline"`) |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background` (`#FAFAFA`) | Cards: `bg-card border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary` (`#E11D48`) for `+ Create Match`, `LIVE` badge, and `Score Live` CTA.
* **Typography Application:**
  * Match Title: `font-heading text-lg font-bold tracking-tight` (`Space Grotesk`)
  * Venue / Date / Format Metadata: `font-sans text-xs text-muted-foreground` (`Inter`)
  * Scores, Overs & Run Rates: `font-mono tabular-nums text-sm font-semibold` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render 4 match card skeletons (`h-32 rounded-xl bg-muted animate-pulse`) matching the stacked list geometry.
2. **Empty / Zero-Data State:**
   * Render a centered dashed card (`border-dashed border-border rounded-xl p-10`) with `"No matches scheduled yet"` and a Coach-only `+ Create Match` CTA (or `"Check back when your coach schedules a fixture"` for Players).
3. **Error & Validation State:**
   * Status transition errors (e.g., `Start Match`) display an inline `destructive` alert banner with `Retry`.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Match card header badges wrap cleanly; inset score strip stacks above full-width action buttons (`Score Live` / `View Scoreboard`).
