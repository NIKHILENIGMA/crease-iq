# Screen UI & Component Specification (`docs/UI_SPEC/005-live-scorer.md`)

> **Screen Number:** `005`  
> **Associated Feature:** `FEAT-03: Mobile-First Live Ball-by-Ball Scorer (Offline-Capable)`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/score/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `ff8bdb1a774e4f57acbcac8050173504` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/6f8c66c7280b48d3b6719686c0d5e99f:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Provide Scorers and Coaches with a bright-sunlight, one-thumb mobile scoring interface featuring live score & chase telemetry, active batter/bowler crease controls, current over ball chips, and offline-first delivery capture.
* **Viewport & Breakpoints:** Mobile-first `390px` full-height (`100dvh`) thumb-reachable layout; on Desktop `>= 1024px`, centered in a focused `max-w-md mx-auto` scoring column inside `SharedAppShell` (or distraction-free scoring mode).
* **Cross-Screen Layout Continuity:**
  * **Header:** Compact `52px` match header (`bg-card border-b border-border`) with Back link, match short title (`MS vs RCXI`), Synced / Offline Queue pill, and Coach-only `End Match` menu.
  * **Color & Typography:** Strictly follows `Crimson Seam & Daylight Chalk` (`#FAFAFA` canvas, `#FFFFFF` cards, `#E11D48` Crimson primary/wicket, `#16A34A` Green boundaries/synced, `#F59E0B` Amber extras/offline).

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams/[teamId]/matches/[matchId]/score"] --> Header["ScorerTopBar (Back + Title + SyncBadge + CoachMenu)"]
    Screen --> Hero["HeroScoreboardCard (LIVE Badge + Target/Need + 148/4 (17.2 ov) + CRR/RRR)"]
    Screen --> Crease["ActiveCreaseCard (Striker/Non-Striker + Swap Strike + Current Bowler + Change)"]
    Screen --> OverStrip["CurrentOverStrip (This Over ball chips: 1, 4, •, W, 6, WD)"]
    Screen --> Keypad["ThumbScoringKeypad (0-3, 4/6/WICKET, WD/NB/BYE/LB, Undo/Retire Hurt)"]
    Screen --> Sheets["Modals: WicketSheet + BowlerSheet + LastDeliveryEditor"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Top Match Bar** | `<ScorerTopBar />` | `@/components/ui/badge`, `@/components/ui/dropdown-menu` | `h-13 bg-card border-b border-border`; Sync pill: `bg-emerald-600/10 text-emerald-700` (or `bg-amber-500/10 text-amber-700` when queued) |
| **Hero Scoreboard Card** | `<HeroScoreboardCard />` | `@/components/ui/card`, `@/components/ui/badge` | `bg-card border-border rounded-xl p-4`; score `text-4xl font-mono font-bold tabular-nums` |
| **Active Crease Card** | `<ActiveCreaseCard />` | `@/components/ui/card`, `@/components/ui/button` | Striker highlighted with `border-l-2 border-primary pl-2`; `Swap Strike ⇄` ghost button |
| **Current Over Strip** | `<CurrentOverStrip />` | Custom ball chip pills | `font-mono text-xs font-semibold rounded-full w-8 h-8`; `4/6` green, `W` crimson, `WD/NB` amber |
| **Scoring Keypad** | `<ThumbScoringKeypad />` | `@/components/ui/button` | Minimum `min-h-[52px]` tap targets; `WICKET` uses `bg-primary text-primary-foreground`; `4` & `6` use subtle emerald border/tint |
| **Wicket & Bowler Sheets** | `<WicketSheet />`, `<BowlerSheet />` | `@/components/ui/sheet` | Conditionally mounted when open so stale batter/bowler state never persists |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background` (`#FAFAFA`) | Cards & Run Keys: `bg-card border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground` (`#E11D48`) reserved for `WICKET` CTA, `LIVE` badge, and active striker indicator.
* **Typography Application:**
  * Match Title: `font-heading font-bold` (`Space Grotesk`)
  * Batter/Bowler Names & Labels: `font-sans text-sm` (`Inter`)
  * Score (`148/4`), Overs (`17.2`), CRR/RRR & Keypad Digits: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render hero scoreboard skeleton (`h-28 rounded-xl bg-muted animate-pulse`), crease card skeleton (`h-32`), and disabled keypad grid until `getScorerState` resolves.
2. **Offline & Sync Queue State:**
   * When `navigator.onLine === false` or deliveries are queued in `IndexedDB`, top badge switches to amber `"Offline • N Queued"`; Undo works locally on queued events before sync.
3. **Error & Validation State:**
   * Sync errors show a non-blocking amber/crimson banner with `"Sync paused — Retrying"` and manual `Sync Now` button; invalid wicket/bowler selection disables confirm CTA.
4. **Responsive Desktop Behavior (`>= 1024px`):**
   * Centers the mobile scoring column (`max-w-md mx-auto py-6`) so Coaches using a laptop still get fast keyboard/mouse scoring without stretched full-width buttons.
