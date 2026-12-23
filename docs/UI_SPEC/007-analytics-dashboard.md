# Screen UI & Component Specification (`docs/UI_SPEC/007-analytics-dashboard.md`)

> **Screen Number:** `007`  
> **Associated Feature:** `FEAT-05: Role-Restricted Cricket Analytics Dashboard`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/analytics/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `35b8f1b1d8a54ec983bf36f2ace7ab63` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/17e63575ca3042beb06e3b6565c4db2b:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Deliver role-restricted cricket performance analytics (Batting, Bowling, Fielding, Phase Splits, Run-Rate Worm, Last-*N* Form, and Dismissal Breakdown). Coaches can filter by any player or team-wide; Players and Scorers see only their own personal metrics plus team-level Run-Rate Worm.
* **Viewport & Breakpoints:** Desktop `1440px` (`256px` left sidebar + 4-col KPI strip + 2-col charts + bottom breakdown card) collapsing to Mobile `390px` (compact `56px` topbar + stacked KPIs & charts).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `SharedAppShell` from [`docs/UI_SPEC/001-team-hub.md`](./001-team-hub.md) (`256px` fixed left sidebar: `Teams`, `Matches`, `Live Scorer`, `Analytics` active).
  * **Main Content Canvas:** `bg-background` (`#FAFAFA`), `p-6 md:p-7 space-y-6`, `max-w-7xl`.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams/[teamId]/analytics"] --> Shell["SharedAppShell (@/components/layout/app-shell)"]
    Shell --> Sidebar["AppSidebar (Teams, Matches, Live Scorer, Analytics active)"]
    Shell --> Main["MainCanvas (bg-background)"]
    Main --> Header["AnalyticsHeader + FilterBar (Player Select [Coach-only], Match, Date, Last N)"]
    Main --> KpiGrid["AnalyticsKpiGrid (4 cards: Batting, Bowling, Fielding, Phase Split)"]
    Main --> ChartsRow["ChartsRow (2-col: RunRateWormChart + PlayerFormChart)"]
    Main --> Breakdown["DismissalAndPhaseCard (Dismissal Progress Bars + Phase Economy/SR Table)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui` / Recharts) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Header & Filter Bar** | `<AnalyticsFilterBar />` | `@/components/ui/select`, `@/components/ui/button` | `playerId` dropdown rendered only when `role === 'coach'`; `lastN` pills (`5`, `10`, `All`) |
| **4-Card KPI Strip** | `<AnalyticsKpiGrid />` | `@/components/ui/card` | `grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`; metrics in `font-mono tabular-nums` |
| **Run-Rate Worm Chart** | `<RunRateWormChart />` | `recharts` (`ResponsiveContainer`, `LineChart`) | 1st Innings stroke `var(--chart-1)` (`#E11D48`), 2nd Innings stroke `var(--chart-2)` (`#F59E0B`), grid `var(--border)` |
| **Last-N Form Chart** | `<PlayerFormChart />` | `recharts` (`ResponsiveContainer`, `ComposedChart`) | Runs bars in `var(--chart-1)` (`#E11D48`) / Strike Rate line in `var(--chart-3)` (`#16A34A`) |
| **Dismissal & Phase Table** | `<DismissalPhaseBreakdown />` | `@/components/ui/card`, `@/components/ui/table` | Horizontal percentage bars (`bg-primary`) + phase-wise SR/Economy table (`font-mono`) |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background` (`#FAFAFA`) | Cards: `bg-card border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary` (`#E11D48`) and `--chart-1` (`#E11D48`) for primary chart series, active filter pills, and dismissal bars; `--chart-2` (`#F59E0B`) and `--chart-3` (`#16A34A`) for secondary series.
* **Typography Application:**
  * Page & Card Titles: `font-heading font-bold tracking-tight` (`Space Grotesk`)
  * Filter Labels & Categories: `font-sans text-sm` (`Inter`)
  * All Cricket Metrics, Axis Ticks, SR/Econ & Percentages: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render 4 KPI card skeletons (`h-28 rounded-xl bg-muted animate-pulse`), 2 chart skeletons (`h-72 rounded-xl bg-muted animate-pulse`), and 1 table skeleton (`h-48`).
2. **Empty / Zero-Data State:**
   * When no completed/scored deliveries match the selected filters, render a centered dashed card (`"No scored deliveries found for this filter"`) with a `"Reset Filters"` outline button.
3. **Error & Validation State:**
   * Failed `/analytics/overview` or `/analytics/trends` queries display a `border-destructive/30 bg-destructive/5` alert banner with `Retry`.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Filter controls wrap into a 2-column compact grid; KPI cards stack `1-col`; Run-Rate Worm and Form charts stack vertically with `h-60` height.
