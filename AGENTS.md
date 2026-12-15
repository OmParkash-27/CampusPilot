# AGENTS.md — CampusPilot AI Coding Assistant Guide

This file provides context for AI coding assistants (Kiro, GitHub Copilot, Cursor, etc.) working on the CampusPilot repository. Read this before making any changes.

---

## Project Identity

**CampusPilot** is a production-ready campus management system. It is **not** a tutorial skeleton or demo app. All features described in the documentation are actually implemented in code.

---

## Stack at a Glance

```
Frontend  Angular 20 · Standalone Components · Angular Signals · PrimeNG 20 Aura
Backend   Node.js · Express 5 · MongoDB (Mongoose 8)
Auth      Cookie-based JWT (httpOnly, secure, sameSite=none) · Refresh-token rotation
Storage   Cloudinary (images + PDFs via memory buffer)
```

---

## Critical Architecture Rules

### Authentication
- Tokens are **httpOnly cookies** — never stored in localStorage or headers.
- Access token: 15 minutes. Refresh token: 30 minutes. Both rotate on every authenticated request.
- The middleware (`backend/middleware/authMiddleware.js`) verifies the access token first. If expired, it rotates using the refresh token and sets new cookies — all transparently to the route handler.
- `req.user` is populated by `verifyToken` and contains `{ id, name, role, email }`.
- **Never bypass `verifyToken` or hardcode user IDs.**

### Role Middleware
- `isAdmin` — admin only
- `isEditor` — admin or editor
- `isTeacher` — admin or teacher
- `isTeacherORisEditor` — admin, editor, or teacher
- Always chain middleware: `verifyToken` → role check → route handler.

### Frontend Auth Interceptors (in order)
1. `AuthInterceptor` — catches 401 `NO_REFRESH_TOKEN`, retries once, redirects to login on second failure
2. `MessageInterceptor` — shows toast notifications from API responses; handles `INVALID_REFRESH_TOKEN` → login redirect
3. `LoadingInterceptor` — shows/hides the global spinner

### Angular Signals (not NgZone)
- The app uses `provideZonelessChangeDetection()` — **do not use `NgZone` or `zone.js` APIs**.
- Use `signal()`, `computed()`, `effect()` for reactive state.
- Services inject using `inject()`, not constructor injection where possible in newer code.

### PrimeNG Version
- PrimeNG **20** with **Aura** preset.
- Dark mode selector: `.my-dark` on `<html>` (class-based, not `prefers-color-scheme`).
- Do **not** use deprecated PrimeNG v17/v18 component APIs.
- Import components individually as standalone (e.g. `import { ButtonModule } from 'primeng/button'`).

---

## Folder Conventions

```
backend/
  controllers/   One file per domain (auth, user, student, dashboard)
  models/        Mongoose schemas
  middleware/    Pure functions: (req, res, next) => void
  routes/        Express router files; import controllers here
  utils/         Stateless helpers (token, cloudinary, cleanup)
  config/        db.js, cloudinary.js — read env vars here

frontend/src/app/
  core/          Singleton services, models, interceptors, guards
  features/      Lazy-loaded role modules: admin/, editor/, teacher/, student/, common/, typing-lab/
  main-layout/   App shell: header, resizable sidebar, speed dial
  pages/         Eagerly-loaded public pages: home, about, contact, login
  shared/        Reusable standalone components: breadcrumb, change-password, dialog-*
```

---

## Common Patterns to Follow

### Adding a new API endpoint
1. Write handler in the relevant `controllers/*.js` file (export a named function)
2. Register in the relevant `routes/*.js` file with correct middleware chain
3. Never call `mongoose.connect()` inside a controller — it's done once in `config/db.js`

### Adding a new Angular page/feature
1. Create a standalone component (`standalone: true`) inside `features/<role>/`
2. Add a lazy route to the role's `.routes.ts` file with `breadcrumb` data
3. Add a sidebar menu item in `main-layout/main.const.ts` with correct `roles[]` array
4. Add `AuthGuard` + `RoleGuard` to the route

### File uploads
- Always use `upload.fields([...])` or `upload.single(...)` from `backend/middleware/uploadMiddleware.js`
- Field `profilePic` → images only
- Field `photos` → images only (legacy)
- Field `documents` → images + PDFs
- Limit: 2 MB per file
- **Always roll back Cloudinary uploads if the DB transaction fails**

### Student documents (new field)
- `Student.photos[]` — legacy string-URL array (kept for backward compat)
- `Student.documents[]` — new structured subdocuments with `{originalName, url, publicId, mimeType, format, size, resourceType, uploadedAt}`
- Use `deleteDocumentsFromCloudinary(documents)` to delete structured docs
- Use `deleteFromCloudinary(urls)` to delete legacy photo URLs

---

## What NOT to Do

- Do **not** store JWTs in `localStorage` or `sessionStorage`
- Do **not** return password fields from any API response
- Do **not** use `any` types unnecessarily in TypeScript
- Do **not** call `window.*` APIs directly in Angular services — inject `DOCUMENT` or `PLATFORM_ID`
- Do **not** add `NgModule`-based components — the entire frontend is standalone
- Do **not** import Angular Material — PrimeNG is the UI library
- Do **not** hardcode MongoDB ObjectIDs or Cloudinary URLs in source code
- Do **not** commit `.env.*` files

---

## Environment Variables Quick Reference

| Variable | Used By | Purpose |
|----------|---------|---------|
| `PORT` | backend | Express listen port |
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Signs access + refresh tokens |
| `CLIENT_URL` | backend | CORS allowed origin (production) |
| `CLOUDINARY_CLOUD_NAME` | backend | Cloudinary cloud identifier |
| `CLOUDINARY_API_KEY` | backend | Cloudinary auth key |
| `CLOUDINARY_API_SECRET` | backend | Cloudinary auth secret |

Frontend environment is configured in `frontend/src/environments/environment.ts` (dev) and `environment.production.ts` (prod). The only frontend env var is `apiUrl` pointing to the backend.

---

## Testing a Change

There are no automated tests currently. Manual verification checklist:

1. Backend starts without errors: `npm run dev` in `backend/`
2. Frontend compiles without errors: `npm start` in `frontend/`
3. Browser console shows no Angular compilation errors
4. Auth flow: register → admin activates → login → access dashboard → logout
5. Protected routes redirect unauthenticated users to `/login`
6. Role guards block wrong-role navigation
7. Dark mode toggle works; theme persists after page refresh
8. Sidebar resize, collapse, and tooltip all work
