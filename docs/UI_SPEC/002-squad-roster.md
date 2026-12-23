# Screen UI & Component Specification (`docs/UI_SPEC/002-squad-roster.md`)

> **Screen Number:** `002`  
> **Associated Feature:** `FEAT-01: Multi-Team Setup, Onboarding & Team Roles`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/roster/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `e17ed816e9c04e36a6445df699993904` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/1d4a0f83528a480a8689aa88e1e3d9c9:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Enable Coaches to share/regenerate 7-day team invite links, filter squad members by specialty or role, and grant/revoke the `Scorer` permission with instant crimson toggle feedback; Players view the read-only squad list.
* **Viewport & Breakpoints:** Desktop `1440px` (`256px` left sidebar + full-width roster table/list) collapsing to Mobile `390px` (compact `56px` topbar + stacked player cards).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `SharedAppShell` from [`docs/UI_SPEC/001-team-hub.md`](./001-team-hub.md) (`256px` fixed left sidebar with 4 global items: `Teams` active, `Matches`, `Live Scorer`, `Analytics`).
  * **Main Content Canvas:** `bg-background` (`#FAFAFA`), `p-6 md:p-7 space-y-6`, `max-w-7xl`.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Screen["Page: /teams/[teamId]/roster"] --> Shell["SharedAppShell (@/components/layout/app-shell)"]
    Shell --> Sidebar["AppSidebar (Teams active, Matches, Live Scorer, Analytics)"]
    Shell --> Main["MainCanvas (bg-background)"]
    Main --> Header["PageHeader ('Mumbai Strikers / Squad Roster' + '+ Invite Players' CTA)"]
    Main --> InviteCard["TeamInviteLinkCard (7-day link, Expiry badge, Copy, Regenerate)"]
    Main --> FilterBar["RosterFilterToolbar (Search + Specialty/Role segmented tabs)"]
    Main --> RosterList["RosterListCard (Avatar + Name/Email + Specialty Pill + Coach Badge / Crimson Scorer Switch)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Breadcrumb & Header** | `<RosterPageHeader />` | `@/components/ui/button` | `+ Invite Players` CTA (`bg-primary text-primary-foreground`) |
| **7-Day Invite Link Card** | `<TeamInviteLinkCard />` | `@/components/ui/card`, `@/components/ui/badge`, `@/components/ui/button` | `bg-card border-border rounded-xl p-5`; link & expiry in `font-mono text-xs` |
| **Filter Toolbar** | `<RosterFilterToolbar />` | `@/components/ui/input`, `@/components/ui/tabs` | Segmented tabs: `All`, `Batters`, `Bowlers`, `All-Rounders`, `Scorers` |
| **Squad Roster List** | `<RosterManager />` | `@/components/ui/card`, `@/components/ui/avatar`, `@/components/ui/badge` | `divide-y divide-border`; columns: Player, Specialty, Role/Scorer Toggle (no quick-stats column) |
| **Scorer Permission Switch** | `<ScorerRoleSwitch />` | `@/components/ui/switch` | Active state uses `data-[state=checked]:bg-primary` (`#E11D48` Crimson) |
| **Coach Role Indicator** | `<CoachRoleBadge />` | `@/components/ui/badge` | Read-only `Coach` pill (`bg-accent text-accent-foreground border-primary/20`) |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** `bg-background` (`#FAFAFA`) | Cards: `bg-card border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary` (`#E11D48`) for `+ Invite Players` CTA, active sidebar item, and enabled `Scorer` toggle switches.
* **Typography Application:**
  * Page Title: `font-heading text-2xl font-bold tracking-tight` (`Space Grotesk`)
  * Player Names, Emails & Specialties: `font-sans text-sm` (`Inter`)
  * Invite URL & Expiry Countdown: `font-mono tabular-nums text-xs` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * Render invite card skeleton (`h-24 rounded-xl bg-muted animate-pulse`) and 6 roster row skeletons (`h-16 border-b border-border bg-muted/50 animate-pulse`).
2. **Empty / Zero-Data State:**
   * If filter returns 0 players, display a compact centered empty state with `"No squad members match this filter"` and a `"Clear Filters"` outline button.
3. **Error & Validation State:**
   * Role toggle failures revert optimistically and show a `destructive` toast (`"Could not update Scorer role. Retry."`).
4. **Responsive Mobile Behavior (`< 768px`):**
   * Invite card stacks link and action buttons vertically; roster rows render as compact mobile cards with Avatar + Name/Specialty on the left and Coach badge / Crimson Scorer switch on the right.
