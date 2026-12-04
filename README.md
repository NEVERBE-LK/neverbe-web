# NEVERBE Web Storefront

E-commerce storefront built with **Vite 7**, **React 19**, **React Router v7**, **Tailwind CSS v4**, **Redux Toolkit**, and **Ant Design**, backed by the **NEVERBE Go + Gin API** (`../server`).

## Tech Stack

- **Build & Dev Server:** Vite 7 (`@vitejs/plugin-react`, `@tailwindcss/vite`)
- **UI & Styling:** React 19, Tailwind CSS v4, Ant Design 6, Framer Motion, Lucide React
- **State & Routing:** Redux Toolkit, React Router DOM v7
- **Services & Security:** Guest-first checkout & order tracking, local wishlist & autofill, Axios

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

## API Configuration

The storefront uses `https://api.neverbe.lk/api/v1` in production and
`http://localhost:8080/api/v1` during local development. No storefront env file
is required.
