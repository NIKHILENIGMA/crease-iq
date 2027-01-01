# Screen UI & Component Specification (`docs/UI_SPEC/010-auth-signup.md`)

> **Screen Number:** `010`  
> **Associated Feature:** `FEAT-01: Authentication — Signup (/signup)`  
> **Target Surface:** `src/app/(auth)/signup/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `stitch://a6b0822f770c4329bede192f38dee57a` ([Open in Google Stitch](https://stitch.withgoogle.com/projects/1317096067039505184))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Register new Coaches, Scorers, and Players via `signUp.email` (`name`, `email`, `password`) with clear validation feedback and seamless `?next=` / claim-link redirect handling.
* **Viewport & Breakpoints:** Desktop `1440px` (`50/50` split-screen `lg:grid-cols-2`) collapsing to Mobile `390px` (compact mobile brand header + full-width form card on `#FAFAFA`).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Shares the exact `AuthSplitShell` pattern with `009-auth-login`.
  * **Left Panel:** `#18181B` Matchday Dark (`bg-zinc-900`) with subtle hairline grid, CreaseIQ mark, headline, and `CRIQ-8492` Instant Squad Onboarding preview card.
  * **Right Panel:** `#FAFAFA` Daylight Chalk (`bg-background`) with `← Back to Home` ghost link and centered `#FFFFFF` form card.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Signup["Page Route: /signup"] --> Split["AuthSplitShell (50/50 Grid)"]
    Split --> Left["DarkShowcasePanel (CreaseIQ Mark + Squad Onboarding Snippet)"]
    Split --> Right["FormCanvas (Back to Home + SignupCard)"]
    SignupCard --> Alert["InlineErrorAlert (role=alert)"]
    SignupCard --> Form["SignupForm (Full Name + Email + Password + Submit)"]
    SignupCard --> Footer["LoginRedirectLink (/login?next=...)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui` / Tailwind) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| Split Auth Shell | `<AuthSplitShell />` | Tailwind Grid | `grid min-h-screen lg:grid-cols-2` |
| Left Dark Showcase | `<AuthBrandPanel />` | Tailwind + `lucide-react` | `bg-zinc-900 text-zinc-50`, `#27272A` onboarding card, `font-mono` invite code |
| Back to Home | `<Link href="/">` | `@/components/ui/button` (`buttonVariants`) | `variant="ghost" size="sm" text-muted-foreground` |
| Signup Card | `<SignupForm />` | `@/components/ui/card`, `@/components/ui/button` | `rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm` |
| Submit CTA | `<Button type="submit">` | `@/components/ui/button` | `w-full bg-primary text-primary-foreground` |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** Left `bg-zinc-900 text-zinc-50` | Right `bg-background text-foreground` | Card `bg-card border-border`
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring`
* **Typography Application:**
  * Form Title: `font-heading text-2xl font-bold tracking-tight` (`Space Grotesk`)
  * Labels & Helper Text: `text-sm font-medium` / `text-sm text-muted-foreground` (`Inter`)
  * Invite Code Preview: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Pending State:**
   * While `pending === true`, disable submit button and show `"Creating account..."`.
   * `Suspense` fallback renders a centered skeleton card matching the form height.
2. **Error & Validation State:**
   * Duplicate email, short password (`minLength={8}`), or server errors render `role="alert"` inline banner (`border-destructive/40 bg-destructive/10 text-destructive`).
3. **Redirect & Query Param Preservation:**
   * Preserve `?next=` query parameter on successful signup (`router.push(nextPath)`) and on the `"Sign in"` link.
4. **Responsive Mobile Behavior (`< 1024px`):**
   * Left dark showcase panel hides on small viewports (`hidden lg:flex`), showing a compact CreaseIQ brand header above the form card on mobile.
