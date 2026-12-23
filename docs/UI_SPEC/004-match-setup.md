# Screen UI & Component Specification (`docs/UI_SPEC/004-match-setup.md`)

> **Screen Number:** `004`  
> **Associated Feature:** `FEAT-02: Match Setup & Flexible Format Configuration`  
> **Target Surface:** `src/app/(dashboard)/teams/[teamId]/matches/` (`CreateMatchWizardDialog`, triggered from `+ Create Match`)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `f95d6524b03145aaae10ee4453ce2af1` ([PNG Preview](https://stitch.googleapis.com/v1/projects/1317096067039505184/files/2eec2734c4e6483fb32306f94818c355:download))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Allow Coaches to configure and create a new match in a fast, 3-step modal wizard (*Match Details* → *Overs & Player Limit* → *Playing Squad*) directly from the Matches List without leaving context.
* **Viewport & Breakpoints:** Desktop `1440px` (centered `max-w-xl` Dialog over dimmed Matches List) collapsing to Mobile `390px` (bottom `Sheet` / full-height mobile modal).
* **Cross-Screen Layout Continuity:**
  * **Trigger Context:** Launched via `+ Create Match` CTA on [`docs/UI_SPEC/003-matches-list.md`](./003-matches-list.md).
  * **Dialog Chrome:** `bg-card border border-border rounded-xl shadow-lg`, 3-step horizontal stepper with `bg-primary` (`#E11D48`) active indicator.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Dialog["CreateMatchWizardDialog (@/components/ui/dialog)"] --> Stepper["WizardStepper (1. Details | 2. Overs & Players | 3. Squad)"]
    Stepper --> Step1["Step1MatchDetails (Mode Toggle, Opponent, Venue Select + Edit, Date/Time)"]
    Stepper --> Step2["Step2OversAndPlayers (5/10/20/Custom Overs + Player Limit, No Phases)"]
    Stepper --> Step3["Step3PlayingSquad (Search, Specialty Filter Pills, Select All, Clickable Rows)"]
    Dialog --> Footer["WizardFooter (Back / Cancel / Next or Create Match CTA)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui`) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| **Modal Container** | `<CreateMatchWizardDialog />` | `@/components/ui/dialog` | `sm:max-w-xl bg-card border-border rounded-xl` (mobile: bottom `Sheet`) |
| **3-Step Stepper** | `<WizardStepper />` | Custom layout (`ol`) | Active step: `bg-primary text-primary-foreground`; completed: `text-primary`; pending: `bg-muted text-muted-foreground` |
| **Step 1: Mode & Venue** | `<Step1MatchDetails />` | `@/components/ui/tabs`, `@/components/ui/select`, `@/components/ui/input`, `@/components/ui/button` | Venue dropdown paired with inline `Edit` icon button to toggle custom venue text input |
| **Step 2: Overs & Players** | `<Step2OversAndPlayers />` | `@/components/ui/button`, `@/components/ui/input` | Quick-tap overs pills (`5`, `10`, `20`, `Custom`) + numeric player limit input; **no phase selection** |
| **Step 3: Squad Checklist** | `<Step3PlayingSquad />` | `@/components/ui/input`, `@/components/ui/checkbox`, `@/components/ui/badge` | Search + specialty pills (`All`, `Batsman`, `Bowler`, `All-Rounder`, `Wicket-Keeper`); `Select All` header; entire row clickable |
| **Wizard Footer** | `<WizardFooter />` | `@/components/ui/button` | `Cancel` (`variant="outline"`), `Back` (`variant="ghost"`), `Next` / `Create Match` (`bg-primary text-primary-foreground`) |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Surface & Borders:** `bg-card text-card-foreground border border-border` (`#FFFFFF` / `#E4E4E7`)
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground` (`#E11D48`) on active step badge, selected mode/overs pill, checked squad checkboxes, and `Next` / `Create Match` CTA.
* **Typography Application:**
  * Dialog & Step Titles: `font-heading font-semibold` (`Space Grotesk`)
  * Labels, Inputs & Player Names: `font-sans text-sm` (`Inter`)
  * Overs Counts & Squad Counter (`11/18`): `font-mono tabular-nums text-xs` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Skeleton State:**
   * While squad roster loads in Step 3, render 5 player row skeletons (`h-12 rounded-lg bg-muted animate-pulse`); `Create Match` button shows spinner + `"Creating..."` disabled state on submit.
2. **Empty / Zero-Data State:**
   * If squad search/filter returns 0 players, display `"No players match your filter"` with a `"Clear Filter"` link inside the checklist area.
3. **Error & Validation State:**
   * Inline field errors (`text-destructive text-xs`) prevent advancing to the next step (e.g., missing opponent name in External mode, overs `< 1`, or fewer than 2 players selected); server errors show a dismissible `destructive` banner above the footer.
4. **Responsive Mobile Behavior (`< 768px`):**
   * Dialog renders as a full-width bottom `Sheet` (`max-h-[90dvh]`) with sticky header stepper and sticky footer buttons so the squad checklist scrolls cleanly with one thumb.
