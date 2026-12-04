# NEVERBE Web Storefront

E-commerce storefront built with **Vite 7**, **React 19**, **React Router v7**, **Tailwind CSS v4**, **Redux Toolkit**, and **Ant Design**, backed by the **NEVERBE Go + Gin API** (`../server`).

## Tech Stack

- **Build & Dev Server:** Vite 7 (`@vitejs/plugin-react`, `@tailwindcss/vite`)
- **UI & Styling:** React 19, Tailwind CSS v4, Ant Design 6, Framer Motion, Lucide React
- **State & Routing:** Redux Toolkit, React Router DOM v7
- **Auth & Services:** Firebase Auth, Google reCAPTCHA v3, Axios

## Getting Started

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:3000`.

## Scripts

- `npm run dev` — Start Vite development server on port 3000
- `npm run build` — Build production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run ESLint
- `npm test` — Run unit tests (`tests/*.test.cjs`) and theme color centralization check
- `npm run check:theme` — Verify no hardcoded hex/rgb color literals exist in source files

## Environment Variables

Vite loads variables prefixed with `VITE_` (or `NEXT_PUBLIC_` via `envPrefix` compatibility):

- `VITE_API_URL` — Base URL for the Go backend API
- `VITE_FIREBASE_*` — Firebase client SDK configuration
- `VITE_RECAPTCHA_SITE_KEY` — Google reCAPTCHA v3 site key
