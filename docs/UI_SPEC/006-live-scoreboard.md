# Screen UI & Component Specification (`docs/UI_SPEC/006-live-scoreboard.md`)

> **Screen Number:** `006`  
> **Associated Feature:** `FEAT-04: Live Match Scoreboard & Scorecard`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `a8550adb75b4c3aaf6a7ae521645387` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/6bde5bb20d414496a84174ca8cd661f5:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Present a live-polling (4-second interval) match scoreboard and full innings-by-innings scorecard (batting, bowling, extras, recent overs, and fall of wickets) for all team members.
* **Viewport & Breakpoints:** Desktop `1440px` (`256px` left sidebar + 8/4-col asymmetric grid) collapsing to Mobile `390px` (compact `56px` topbar + single-column stacked cards with horizontally scrollable batting/bowling tables).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `SharedAppShell` from [`docs/UI_SPEC/001-team-hub.md`](./001-team-hub.md) (`256px` fixed left sidebar: `Teams`, `Matches` active, `Live Scorer`, `Analytics`).
  * **Main Content Canvas:** `bg-background` (`#FAFAFA`), `p-6 md:p-7 space-y-6`, `max-w-7xl`.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams/[teamId]/matches/[matchId]"] --> Shell["SharedAppShell (@/components/layout/app-shell)"]
    Shell --> Sidebar["AppSidebar (Teams, Matches active, Live Scorer, Analytics)"]
    Shell --> Main["MainCanvas (bg-background)"]
    Main --> Header["MatchHeader (Title + LIVE Badge + 'Score Live' CTA + 4s Sync Label)"]
    Main --> HeroBanner["MatchHeroScoreBanner (Team 1 vs Team 2 Totals, Target/Need, CRR/RRR)"]
    Main --> Tabs["ScoreboardTabs ('Live Scoreboard' | 'Full Scorecard' + Innings Switcher)"]
    Tabs --> Grid["ContentGrid (8-col Left / 4-col Right)"]
    Grid --> Left["BattingCardTable + BowlingCardTable"]
    Grid --> Right["RecentOversCard + ExtrasCard + FallOfWicketsCard"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Match Header & CTA** | `<MatchScoreboardHeader />` | `@/components/ui/badge`, `@/components/ui/button` | `LIVE` badge `bg-primary/10 text-primary`; `Score Live` CTA `bg-primary text-primary-foreground` (Coach/Scorer only) |
| **Hero Score Banner** | `<MatchHeroBanner />` | `@/components/ui/card` | `bg-card border-border rounded-xl p-5`; scores in `text-3xl font-mono font-bold tabular-nums` |
| **View & Innings Tabs** | `<ScoreboardTabs />` | `@/components/ui/tabs` | Segmented tabs in `bg-muted p-1 rounded-lg` |
| **Batting & Bowling Cards** | `<MatchScorecard />` | `@/components/ui/card`, `@/components/ui/table` | Active batters highlighted with `bg-accent/50`; numeric columns `text-right font-mono tabular-nums` |
| **Recent Overs & FoW** | `<RecentOversPanel />`, `<FallOfWicketsCard />` | `@/components/ui/card`, `@/components/ui/badge` | Ball chips (`4/6` green, `W` crimson, `WD/NB` amber) in `font-mono text-xs` |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background` (`#FAFAFA`) | Cards: `bg-card border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary` (`#E11D48`) for `LIVE` indicator, `Score Live` CTA, and wicket (`W`) ball chips.
* **Typography Application:**
  * Match & Section Titles: `font-heading font-bold tracking-tight` (`Space Grotesk`)
  * Player Names & Dismissals: `font-sans text-sm` (`Inter`)
  * Scores, Overs, Strike Rates, Economy & FoW: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render hero banner skeleton (`h-28 rounded-xl bg-muted animate-pulse`) and two table card skeletons (`h-64 rounded-xl bg-muted animate-pulse`).
2. **Scheduled / Not-Started State:**
   * When match status is `scheduled`, show `"Match hasn't started yet"` empty state card with match start time and Coach-only `Start Match` CTA.
3. **Error & Polling Recovery State:**
   * Failed 4-second poll shows a subtle `"Reconnecting to live feed..."` muted/amber indicator without clearing the last known scorecard.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Hero banner stacks Team 1 and Team 2 vertically; 8/4-column grid stacks into single column; batting/bowling tables wrap in `overflow-x-auto` with sticky first `Batter`/`Bowler` column.
