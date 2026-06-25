# Medical Appointment Booking Application

A medical appointment booking application built with React, Vite, and a PostgreSQL database.

## Technologies Used

- **Frontend**: React 18, Vite, TypeScript
- **Styling**: Tailwind CSS, shadcn-ui, Framer Motion
- **State Management & Data Fetching**: TanStack Query (React Query)
- **Routing**: React Router DOM
- **Backend**: Supabase (Database, Auth, Edge Functions)
- **Icons**: Lucide React
- **Validation**: Zod, React Hook Form
- **Testing**: Playwright, Vitest

## Getting Started

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Run the development server**:
    ```bash
    npm run dev
    ```

4.  **Build for production**:
    ```bash
    npm run build
    ```

5.  **Preview the production build locally**:
    ```bash
    npm run preview
    ```

## Deploy to GitHub + Vercel

1. Push the repo to GitHub (create a branch, commit, open a PR — do not push directly to `main`).
2. Import the project in [Vercel](https://vercel.com/new).
3. Use these settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Optional env vars (see `.env.example`): `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` for video calls.
5. Deploy. Vercel serves the SPA via `vercel.json` rewrites; static PWA files (`sw.js`, `manifest.webmanifest`, icons) are copied from `public/` automatically.

## Progressive Web App (PWA)

The app can be installed on phones and desktops:

- **Android / Chrome / Edge**: use the in-app “Instalar app” banner, or the browser menu → “Install app”.
- **iPhone / iPad (Safari)**: tap **Share** → **Add to Home Screen** (the app shows step-by-step instructions on first visit).

PWA assets live in `public/`:

- `manifest.webmanifest` — app name, theme color, standalone display mode
- `sw.js` — offline shell caching for faster loads
- `icons/` — 192px and 512px icons (generated from `src/recursos/app-logo.jpg` at build time)

Icons are regenerated on `npm run dev` and `npm run build` via `scripts/prepare-pwa-icons.mjs`.

## Project Structure

- `src/`: React source code
- `supabase/`: Supabase Edge Functions and configuration
- `public/`: Static assets
- `playwright/`: End-to-end tests

# Projecto-Final
