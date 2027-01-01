<div align="center">

  <img src="./public/brand/logo.svg" alt="Creaze Logo" height="64" />

  <h1>Creaze — Cricket Performance Tracker &amp; Live Scorer</h1>

  <p>
    A mobile-first cricket scoring and performance analytics platform built for <strong>Coaches</strong>, <strong>Scorers</strong>, and <strong>Players</strong>. Score matches ball-by-ball offline from the boundary line and turn every delivery into live scoreboards and role-restricted coaching insights.
  </p>

  <!-- BADGES -->
  <p>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
    <a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black" alt="Drizzle ORM" /></a>
    <a href="https://neon.tech/"><img src="https://img.shields.io/badge/PostgreSQL_/_NeonDB-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
    <a href="https://www.better-auth.com/"><img src="https://img.shields.io/badge/Better_Auth-18181B?style=flat-square" alt="Better Auth" /></a>
  </p>

  <!-- QUICK LINKS -->
  <p>
    <a href="#-screenshots">Screenshots</a> •
    <a href="#-key-features">Key Features</a> •
    <a href="#%EF%B8%8F-tech-stack">Tech Stack</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#%EF%B8%8F-environment-variables">Env Vars</a> •
    <a href="#-deployment-vercel">Deployment</a> •
    <a href="#-documentation">Docs</a>
  </p>

</div>

---

## 📸 Screenshots

<div align="center">
  <table>
    <tr>
      <td align="center"><b>Home &amp; Matchday Preview</b></td>
      <td align="center"><b>Team Hub &amp; Workspace Switcher</b></td>
    </tr>
    <tr>
      <td><img src="./docs/screenshots/01-home-landing.png" alt="Creaze Home Page" width="420" /></td>
      <td><img src="./docs/screenshots/02-team-hub.png" alt="Creaze Team Hub" width="420" /></td>
    </tr>
    <tr>
      <td align="center"><b>Mobile Live Ball-by-Ball Scorer</b></td>
      <td align="center"><b>Live Match Scoreboard &amp; Scorecard</b></td>
    </tr>
    <tr>
      <td><img src="./docs/screenshots/03-live-scorer.png" alt="Creaze Live Scorer" width="420" /></td>
      <td><img src="./docs/screenshots/04-live-scoreboard.png" alt="Creaze Live Scoreboard" width="420" /></td>
    </tr>
    <tr>
      <td align="center"><b>Coach Cricket Analytics Dashboard</b></td>
      <td align="center"><b>Squad Roster, Invites &amp; Announcements</b></td>
    </tr>
    <tr>
      <td><img src="./docs/screenshots/05-analytics-dashboard.png" alt="Creaze Analytics Dashboard" width="420" /></td>
      <td><img src="./docs/screenshots/06-squad-roster.png" alt="Creaze Squad Roster" width="420" /></td>
    </tr>
  </table>
</div>

---

## ✨ Key Features

### 🏏 Matchday & Live Scoring
* **Offline-First Ball-by-Ball Scorer:** One-thumb mobile scoring keypad backed by an `IndexedDB` (`idb`) queue with idempotent sync, undo, strike rotation, extras, wickets, and automatic second-innings chase completion.
* **Flexible Match Configuration:** Support for `5`, `10`, `20`, `50`, or custom overs, **External Opponent** or **Intra-Squad Practice** modes, and saved **Team Venues** from Team Settings.
* **Live Scoreboard & Scorecard:** Real-time polling scoreboard, full batting/bowling/fall-of-wickets scorecards, and match result summaries.

### 📊 Analytics & Privacy
* **Role-Restricted Cricket Analytics:** Batting, bowling, fielding, custom phase-wise breakdowns (`Powerplay`, `Middle`, `Death`), over-by-over **Run-Rate Worm**, and last-*N*-match form trends.
* **Server-Enforced Player Privacy:** Coaches view full squad telemetry, while Players only receive their own individual metrics and team-level run rates from the API.

### 🛡️ Team Operations & Auth
* **Multi-Team Workspaces & Roles:** Isolated team workspaces with `Coach`, `Scorer`, and `Player` roles, 7-day `/join?token=...` invite links, and a sidebar workspace switcher.
* **Team Events & Announcements:** Coach-managed match-day events board (`/teams/[teamId]/events`) and one-way `no-reply` team email announcements via **Resend**.
* **Profile & Team Settings:** Sectioned `/settings` (First/Last name, global cricket role, notification opt-in, password change) and `/teams/[teamId]/settings` (team logo via **Cloudinary**, team venues).

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework & Language** | [Next.js 16](https://nextjs.org/) (App Router, Turbopack), [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **Styling & UI** | [Tailwind CSS v4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) (Base UI), [lucide-react](https://lucide.dev/), [Recharts](https://recharts.org/) |
| **Database & ORM** | [PostgreSQL](https://www.postgresql.org/) ([NeonDB](https://neon.tech/) / Docker), [Drizzle ORM](https://orm.drizzle.team/), [Zod](https://zod.dev/) |
| **Authentication** | [Better Auth](https://www.better-auth.com/) (`organization` plugin) |
| **Client State & Offline** | [TanStack Query](https://tanstack.com/query), [Zustand](https://zustand-demo.pmnd.rs/), [`idb`](https://github.com/jakearchibald/idb) (IndexedDB) |
| **Email & Media** | [Resend](https://resend.com/) (transactional & team emails), [Cloudinary](https://cloudinary.com/) (avatars & team logos) |
| **Quality & Testing** | `pnpm`, [Biome](https://biomejs.dev/), [Vitest](https://vitest.dev/), Husky, Commitlint |

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** 22+
* **pnpm** (`npm i -g pnpm`)
* **Docker** (for local Postgres) or a **NeonDB** database URL

### Installation

1. **Clone the repository**
   ```powershell
   git clone https://github.com/NIKHILENIGMA/creaze.git
   cd creaze
   ```

2. **Install dependencies**
   ```powershell
   pnpm install
   ```

3. **Configure environment variables**
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Fill in your database, Better Auth, Resend, and Cloudinary credentials in `.env.local`.

4. **Start local Postgres & run database migrations**
   ```powershell
   pnpm up
   pnpm db:migrate
   ```
   *(Skip `pnpm up` if you are pointing `DATABASE_URL` directly to NeonDB.)*

5. **Start the development server**
   ```powershell
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## ⚙️ Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL / NeonDB pooled connection string | `postgresql://user:pass@host:5432/db` |
| `BETTER_AUTH_SECRET` | 32+ char secret used to sign sessions | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Base URL of the app for Better Auth | `https://creaze.app` |
| `NEXT_PUBLIC_APP_URL` | Public URL used for `/join?token=...` invite links | `https://creaze.app` |
| `RESEND_API_KEY` | Resend API key for password resets & team emails | `re_xxxxxxxxxxxxx` |
| `RESEND_FROM_EMAIL` | Verified Resend sender email address | `noreply@yourdomain.com` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your-cloud-name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `your-api-key` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your-api-secret` |

---

## 📂 Project Structure

```text
├── docs/                  # PRD, architecture, schema, API contracts, UI specs & memory
├── public/brand/          # Creaze logo.svg, icon-192.svg, icon-512.svg & PWA manifest
├── src/
│   ├── app/               # Next.js App Router ((auth), (dashboard), join, api/v1)
│   ├── components/        # Feature UI (analytics, auth, events, matches, scorer, teams, ui)
│   ├── db/                # Drizzle client, schema tables & SQL migrations
│   ├── hooks/             # TanStack Query & offline scorer hooks
│   └── lib/               # Auth, offline IndexedDB queue, domain services & Zod validators
├── tests/                 # Vitest unit & integration test suites
└── .env.example           # Environment variable template
```

---

## 🧪 Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Next.js development server (Turbopack) |
| `pnpm build` | Build production bundle |
| `pnpm typecheck` | Run `next typegen && tsc --noEmit` |
| `pnpm lint` | Run Biome lint & format checks |
| `pnpm test` | Run Vitest test suites |
| `pnpm db:migrate` | Apply Drizzle SQL migrations |

---

## 🚢 Deployment (Vercel)

1. Provision a **NeonDB** PostgreSQL database and run `pnpm db:migrate` against its pooled connection string.
2. Verify your sending domain in **Resend** and create a `RESEND_API_KEY` + `RESEND_FROM_EMAIL`.
3. Import the GitHub repository into **Vercel** (`main` branch).
4. Add all environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**.
5. Deploy and verify `GET /api/health`.

---

## 📖 Documentation

* [Product Requirements (`docs/PRD.md`)](./docs/PRD.md)
* [System Architecture (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)
* [Data Model & Schemas (`docs/SCHEMA_MODEL.md`)](./docs/SCHEMA_MODEL.md)
* [API Contracts (`docs/api/README.md`)](./docs/api/README.md)
* [Brand Design System (`docs/BRAND_DESIGN.md`)](./docs/BRAND_DESIGN.md)
