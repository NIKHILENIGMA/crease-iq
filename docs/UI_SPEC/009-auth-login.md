# Screen UI & Component Specification (`docs/UI_SPEC/009-auth-login.md`)

> **Screen Number:** `009`  
> **Associated Feature:** `FEAT-01: Authentication — Login (/login)`  
> **Target Surface:** `src/app/(auth)/login/page.tsx` (Next.js App Router)  
> **Brand Contract:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)  
> **Stitch Screen ID & URL:** `stitch://e0a4b5bad4f24c74a82d33b96b1c9c54` ([Open in Google Stitch](https://stitch.withgoogle.com/projects/1317096067039505184))  
> **Visual Approval Status:** `🟢 APPROVED_FOR_SLICE`

---

## 1. Visual Overview & Cross-Screen Continuity

* **Screen Goal:** Authenticate returning Coaches, Scorers, and Players via email/password (`signIn.email`) with clear error feedback, forgot-password recovery, and `next` redirect preservation.
* **Viewport & Breakpoints:** Desktop `1440px` (`50/50` split-screen `lg:grid-cols-2`) collapsing to Mobile `390px` (compact dark brand header or hidden showcase panel + full-width form card on `#FAFAFA`).
* **Cross-Screen Layout Continuity (Shared Shell):**
  * **Referenced Existing Screens:** Matches `008-home-landing` and `010-auth-signup` split-screen auth shell (no global topbar or sidebar).
  * **Left Panel:** `#18181B` Matchday Dark (`bg-zinc-900`) with subtle hairline grid, CreaseIQ mark, headline, and live matchday telemetry card.
  * **Right Panel:** `#FAFAFA` Daylight Chalk (`bg-background`) with `← Back to Home` ghost link and centered `#FFFFFF` form card.

---

## 2. Stitch-to-Workspace Component Hierarchy

```mermaid
graph TD
    Login["Page Route: /login"] --> Split["AuthSplitShell (50/50 Grid)"]
    Split --> Left["DarkShowcasePanel (CreaseIQ Mark + Telemetry Snippet)"]
    Split --> Right["FormCanvas (Back to Home + LoginCard)"]
    LoginCard --> Alert["InlineErrorAlert (role=alert)"]
    LoginCard --> Form["LoginForm (Email + Password + Forgot Link + Submit)"]
    LoginCard --> Footer["SignupRedirectLink (/signup?next=...)"]
```

### Component Mapping Table

| Stitch Visual Zone | Target Workspace Component | UI Library Primitive (`shadcn/ui` / Tailwind) | Props, Variants & Token Classes |
| :--- | :--- | :--- | :--- |
| Split Auth Shell | `<AuthSplitShell />` (or shared auth layout) | Tailwind Grid | `grid min-h-screen lg:grid-cols-2` |
| Left Dark Showcase | `<AuthBrandPanel />` | Tailwind + `lucide-react` | `bg-zinc-900 text-zinc-50`, `#27272A` telemetry card, `font-mono` score |
| Back to Home | `<Link href="/">` | `@/components/ui/button` (`buttonVariants`) | `variant="ghost" size="sm" text-muted-foreground` |
| Login Card | `<LoginForm />` | `@/components/ui/card`, `@/components/ui/button` | `rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm` |
| Submit CTA | `<Button type="submit">` | `@/components/ui/button` | `w-full bg-primary text-primary-foreground` |

---

## 3. Token & Styling Contract (Synced with `docs/BRAND_DESIGN.md`)

* **Canvas & Surfaces:** Left `bg-zinc-900 text-zinc-50` | Right `bg-background text-foreground` | Card `bg-card border-border`
* **Primary Accent (10% Rule):** `bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring`
* **Typography Application:**
  * Form Title: `font-heading text-2xl font-bold tracking-tight` (`Space Grotesk`)
  * Labels & Helper Text: `text-sm font-medium` / `text-sm text-muted-foreground` (`Inter`)
  * Telemetry Preview: `font-mono tabular-nums` (`JetBrains Mono`)

---

## 4. Mandatory Edge States & Interaction Flows

1. **Loading / Pending State:**
   * While `pending === true`, disable submit button and show `"Signing in..."` (`disabled={pending}`).
   * `Suspense` fallback renders a centered skeleton card matching the form height to avoid layout shift.
2. **Error & Validation State:**
   * Invalid credentials or network failures render `role="alert"` inline banner (`border-destructive/40 bg-destructive/10 text-destructive`).
3. **Redirect & Query Param Preservation:**
   * Preserve `?next=` query parameter on successful login (`router.push(nextPath)`) and on the `"Create an account"` link.
4. **Responsive Mobile Behavior (`< 1024px`):**
   * Left dark showcase panel hides on small viewports (`hidden lg:flex`), showing a compact CreaseIQ brand header above the form card on mobile.
