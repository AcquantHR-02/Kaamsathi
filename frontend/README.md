# Kaamsathi – Frontend

Next.js 16 (App Router) · React 19 · TypeScript · AntD v6 · RTK Query · styled-components.
Rules, structure and progress: `CLAUDE.md`. Product idea: `../backend/Job_Portal_Project_Reference.md`.

## Run
1. Start the backend (`KaamsathiApplication`, port 8080).
2. In `frontend/`: `npm install` (first time), then `npm run dev` → http://localhost:3000

The browser only calls this app's `/api/*`; the Next.js server forwards to the backend and keeps the
login tokens in httpOnly cookies.

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build / run it (never build while dev runs) |
| `npm run lint` | ESLint |
| `npm run format` | Prettier on `src/` |
| `npm run test:e2e` | Playwright tests (Chromium) |

Backend gaps the screens need: `BACKEND_REQUESTS.md`.
