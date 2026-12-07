# Aryan Hans — Portfolio & Frontend Admin CMS

A production-quality, dark glassmorphism personal developer portfolio and frontend Content Management System (CMS) built for **Aryan Hans** (GoHighLevel Developer & Automation Specialist | WordPress Developer).

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Framer Motion** (scroll reveals, smooth transitions, reduced-motion aware)
- **Lucide React** icons
- **React Router DOM** (`/` for public portfolio, `/admin` for CMS dashboard)

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Routes & Admin Protection

- **Public Portfolio:** `/`
- **Admin Dashboard:** `/admin` (or press `Ctrl + Shift + A` from the portfolio; public admin links are hidden by default)
  - **Admin Email:** `admin@aryanhans.com`
  - **Password:** Verified via salted SHA-256 digest (`src/services/authService.ts`) or `.env.local` overrides
  - **Change Password:** Sign in to `/admin` → **Security & Password** to set a custom email and salted SHA-256 password hash, configure idle auto-lock, or copy a `.env.local` hash config for production builds.

## Admin CMS Modules

1. **Dashboard Overview** — Site status, metrics, quick shortcuts, recent edits log, last saved timestamp
2. **Website Settings** — Site name, logo text, title, footer, loader toggle, section visibility
3. **Hero Manager** — Headline parts, badge, description, CTAs, image picker, floating cards, visibility toggles
4. **About Manager** — Heading, biography paragraphs, profile image, location, company
5. **Skills Manager** — Category-organized skills (CRM & Automation, CMS & E-commerce, Frontend, SEO & Integrations, Programming & Databases), add/edit/delete/reorder/visibility
6. **Experience Manager** — Vertical timeline roles, responsibilities, reorder, visibility
7. **Project Manager** — Featured projects, live URLs, tech tags, screenshots, add/edit/delete/reorder
8. **Education & Languages** — Degrees, certifications, spoken languages
9. **Contact Manager** — Email, phone, location, LinkedIn, form labels
10. **Social Links Manager** — Platforms, URLs, visibility (GitHub remains hidden until a valid URL is configured)
11. **Navigation Manager** — Header menu items, order, visibility, CTA buttons
12. **SEO Manager** — Page title, meta description, keywords, Open Graph tags, favicon
13. **Theme Customizer** — Dark/light presets, accents, background/text colors, glass opacity, blur intensity, border radius, animation intensity
14. **Media Library** — Upload images, add external URLs, preview, replace, categorize, delete
15. **Resume Manager** — Upload/replace resume PDF, embedded PDF preview, download button text
16. **Security & Password** — Change admin email/password (salted SHA-256), stealth mode toggle, idle auto-lock timeout, `.env.local` hash generator
17. **Preview Website** — Responsive desktop/tablet/mobile live preview

## SMTP Email Delivery Setup

The Contact form sends `POST /api/contact` (proxied to `server/smtp-server.mjs` in local dev, and compatible with `api/contact.js` on Vercel).

1. Copy `.env.example` to `.env.local` and set your SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_TO`).
2. Start the SMTP server alongside Vite:

```bash
npm run smtp
npm run dev
```

You can also switch delivery mode between **SMTP Backend**, **FormSubmit**, or **Web3Forms** inside `/admin` → **Contact Information**.

## Deploy to Netlify

This repository includes `netlify.toml` and serverless SMTP functions under `netlify/functions/`:

1. Push this project to a GitHub repository (`.gitignore` already excludes `.env.local` and `node_modules`).
2. In **Netlify** → **Add new site** → **Import an existing project**, select your repo:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
3. In **Site configuration → Environment variables**, add your Gmail SMTP keys:
   - `SMTP_HOST` = `smtp.gmail.com`
   - `SMTP_PORT` = `465`
   - `SMTP_SECURE` = `true`
   - `SMTP_USER` = `aryanhans8390@gmail.com`
   - `SMTP_PASS` = your 16-character Gmail App Password
   - `SMTP_FROM` = `"Aryan Hans Portfolio <aryanhans8390@gmail.com>"`
   - `SMTP_TO` = `aryanhans8390@gmail.com`
4. Trigger a deploy — `/api/contact`, `/api/health`, and `/admin` SPA routing will all work automatically.

## Architecture & Storage Notes

- **Swappable Persistence:** Portfolio CMS edits persist in `localStorage` via `src/services/storageService.ts` (easily replaceable with a REST API/database).
- **Browser Storage Quota:** `localStorage` has a ~5MB limit; large uploaded images are automatically optimized as WebP, and resume PDFs should stay under 2MB.
