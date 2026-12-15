# CampusPilot — Architecture

## High-Level Overview

```
Browser
  │
  │  HTTP + httpOnly cookies
  ▼
Angular 20 SPA (port 4200 dev / port 80 production)
  │
  │  REST API calls  (withCredentials: true)
  ▼
Express 5 API Server (port 5000)
  │          │
  │          │  Cloudinary SDK (multer memory buffer → Cloudinary)
  │          ▼
  │       Cloudinary (images + PDFs)
  │
  │  Mongoose
  ▼
MongoDB (campuspilot database)
```

---

## Backend Architecture

### Entry Point

`backend/server.js` bootstraps the application in this order:
1. Load `.env.<NODE_ENV>` via dotenv
2. Apply CORS with an allowlist
3. Attach express.json, urlencoded, cookie-parser
4. Attach Winston logging middleware
5. Connect to MongoDB
6. Mount route handlers under `/api/*`
7. Serve static files from `./public` under `/api`
8. Attach the error handler middleware
9. Start the HTTP server and schedule `cleanupExpiredTokens()` via node-cron

### Middleware Chain (per request)

```
Incoming request
  → CORS
  → express.json / urlencoded
  → cookie-parser
  → logMiddleware (Winston)
  → Route handler
      → verifyToken        (checks/rotates JWT cookies)
      → role middleware     (isAdmin / isEditor / etc.)
      → upload middleware   (Multer, if file upload)
      → controller function
  → errorHandler
```

### Authentication Flow

**Login:**
1. `POST /api/auth/login` receives email + password
2. Find user by email; check permanentlyBlocked, lockUntil
3. Compare bcrypt password; on failure increment loginAttempts, apply lock rules
4. On success: generate access token (15 min) + refresh token (30 min, unique JTI)
5. Hash refresh token with bcrypt; store `{hashedToken, jti, userAgent, ip, expiresAt}` in `user.refreshTokens[]`
6. Set `accessToken` and `refreshToken` as httpOnly cookies
7. Return `{ message: 'Login successful' }` (no token in body)

**Authenticated request:**
1. `verifyToken` reads cookies
2. If no refreshToken → 401 `NO_REFRESH_TOKEN`
3. Verify refreshToken signature; if invalid → 403 `INVALID_REFRESH_TOKEN`, clean DB
4. Find user document; check refreshToken JTI exists in `user.refreshTokens[]`
5. If accessToken present and valid → attach `req.user`, call `next()`
6. If accessToken expired → rotate: generate new access + refresh tokens, update DB slot atomically via `findOneAndUpdate`, set new cookies, attach `req.user`, call `next()`

**Rotation race condition protection:**
- In-process `rotationLocks` Map prevents concurrent requests for the same user from triggering parallel rotations
- `findOneAndUpdate` with old JTI as a filter guard makes the rotation atomic at the database level

### Database Schemas

#### User

```
_id           ObjectId
name          String (required)
email         String (required, unique)
password      String (bcrypt hashed, required)
role          'student' | 'editor' | 'teacher' | 'admin'  (default: 'student')
status        Boolean  (default: false — inactive until Admin activates)
profilePic    String   (Cloudinary URL, default: '')
loginAttempts Number   (default: 0)
lockUntil     Date     (null until a lockout)
permanentlyBlocked Boolean (default: false)
refreshTokens [{
  token     String (bcrypt-hashed refresh token)
  jti       String (unique JWT ID)
  userAgent String
  ip        String
  createdAt Date
  expiresAt Date
}]
timestamps    createdAt, updatedAt
```

#### Student

```
_id           ObjectId
user          ObjectId → User (required, unique)
rollNo        String   (required, unique)
enrollmentNo  String   (unique, sparse)
courses       [{
  course      'MCA' | 'MBA' | 'BCA' | 'BBA'
  batchYear   Number   (1900 – current year)
  status      'active' | 'inactive' | 'graduated'
}]
dob           Date
gender        'Male' | 'Female' | 'Other'
phone         String
address       { street, city, state, zip }
guardianName  String
guardianContact String
photos        [String]   (legacy Cloudinary URLs)
documents     [{
  originalName String
  url          String (Cloudinary secure URL)
  publicId     String (Cloudinary public ID for deletion)
  mimeType     String
  format       String
  size         Number (bytes)
  resourceType 'image' | 'raw'
  uploadedAt   Date
}]
createdBy     String (email of creating user)
updatedBy     String (email of last updating user)
timestamps    createdAt, updatedAt
```

---

## API Reference

### Auth — `/api/auth`

| Method | Path | Auth | Body / Notes |
|--------|------|------|-------------|
| POST | `/register` | None | `multipart/form-data`: name, email, password, profilePic? |
| POST | `/login` | None | `multipart/form-data`: email, password |
| POST | `/logout` | Cookie | Clears cookies, removes current-device token slot |
| GET | `/profile` | verifyToken | Returns current user (no password) |
| PUT | `/change-password` | verifyToken | JSON: oldPassword, newPassword |
| GET | `/devices` | verifyToken | Returns all active session devices |
| POST | `/logout-device` | verifyToken | JSON: deviceId |
| POST | `/logout-devices` | verifyToken | Clears all sessions |
| GET | `/session` | verifyToken | Returns `{ ok: true }` if session valid |

### Users — `/api/users` (Admin only except GET /:id)

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/` | verifyToken + isAdmin | Returns all users |
| GET | `/:id` | verifyToken | Returns single user |
| POST | `/` | verifyToken + isAdmin | Create user; `multipart/form-data` |
| PUT | `/:id` | verifyToken + isAdmin | Update user; `multipart/form-data` |
| PUT | `/update-role/:id` | verifyToken + isAdmin | JSON: role |
| PUT | `/update-status/:id` | verifyToken + isAdmin | JSON: status (boolean) |
| DELETE | `/:id` | verifyToken | Cascade deletes Student if applicable |

### Students — `/api/students`

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/` | verifyToken | All students (populated) |
| GET | `/new-registered` | verifyToken + isTeacherORisEditor | Self-registered users with no Student record |
| GET | `/:id` | verifyToken | Single student (populated) |
| POST | `/` | verifyToken + isTeacherORisEditor | `multipart/form-data`; with userId → addStudentDetails, without → createNewStudent |
| PUT | `/:id` | verifyToken + isEditor | Full update; `multipart/form-data` with deletePhotosUrls, deleteDocumentIds |
| PUT | `/` | verifyToken | Student self-upload documents (uses session user ID) |
| DELETE | `/:id` | verifyToken + isAdmin | Deletes student + Cloudinary files |

### Dashboard — `/api/dashboard`

| Method | Path | Auth | Returns |
|--------|------|------|---------|
| GET | `/admin` | verifyToken + isAdmin | Counts, latest users/students, charts data |
| GET | `/editor` | verifyToken + isEditor | Per-user stats and recent records |
| GET | `/teacher` | verifyToken + isTeacher | Same shape as editor |
| GET | `/student` | verifyToken | Logged-in student's own full record |
| GET | `/student/:studentId` | verifyToken + isAdmin | Specific student's full record (admin viewer) |

---

## Frontend Architecture

### Application Bootstrap

`app.config.ts` configures:
- `provideZonelessChangeDetection()` — signal-based, no NgZone
- `APP_INITIALIZER` — calls `authService.loadCurrentUser()` to hydrate state before first render
- PrimeNG with Aura preset, dark mode selector `.my-dark`
- Three HTTP interceptors: `AuthInterceptor` → `MessageInterceptor` → `LoadingInterceptor`

### Module Structure

```
app.routes.ts       Root routes, all children of MainLayout component
├── home            Home (eager)
├── login           Login (eager)
├── about           About (eager)
├── contact         Contact (eager)
├── change-password Change Password (eager)
├── admin/          Lazy — ADMIN_ROUTES
│   ├── dashboard   Admin Dashboard
│   ├── user-list   User List
│   ├── user-add-edit User Create/Edit
│   └── common/     → COMMON_ROUTES
├── editor/         Lazy — EDITOR_ROUTES
│   ├── dashboard   Editor Dashboard
│   └── common/     → COMMON_ROUTES
├── teacher/        Lazy — TEACHER_ROUTES
│   ├── dashboard   Teacher Dashboard
│   └── common/     → COMMON_ROUTES
├── student/        Lazy — STUDENT_ROUTES
│   ├── dashboard   Student Dashboard
│   ├── upload-files Upload Documents
│   └── view-documents View Documents
├── typing-lab/     Lazy — TYPING_LAB_ROUTES
└── **              Redirect to home
```

`COMMON_ROUTES` (shared by admin/editor/teacher under their respective prefix):
- `student-list`, `student-new-register-list`, `student-add-edit`, `student-add-edit/add-details/:userId`, `student-add-edit/edit/:studentId`

### State Management

The app uses Angular Signals exclusively — no NgRx, no BehaviorSubject patterns for shared state.

| Signal / Service | Location | Purpose |
|-----------------|----------|---------|
| `AuthService.current_user` | `core/services/auth/` | Logged-in user; `WritableSignal<User\|null>` |
| `MainLayoutService.user` | `main-layout/` | Mirrors auth state for the layout |
| `MainLayoutService.isMobile` | `main-layout/` | `computed(() => windowWidth() < 768)` |
| `MainLayoutService.menuSignal` | `main-layout/` | Filtered menu items for the sidebar |
| `AdminStudentContextService.selectedStudent` | `core/services/admin-student-context/` | Student Admin is currently viewing |
| `BreadcrumbService.state` | `shared/services/breadcrumb/` | Current breadcrumb trail from route tree |

### HTTP Interceptor Order

Interceptors are registered in `app.config.ts`:
```
withInterceptors([AuthInterceptor, MessageInterceptor, LoadingInterceptor])
```
On **response/error** path, Angular unwinds them in reverse: `LoadingInterceptor` → `MessageInterceptor` → `AuthInterceptor`.

- **LoadingInterceptor**: `finalize()` hides spinner (minimum 2 s display)
- **MessageInterceptor**: shows success/error toasts; passes through `NO_REFRESH_TOKEN` errors without toasting so `AuthInterceptor` can retry
- **AuthInterceptor**: on `401 NO_REFRESH_TOKEN`, retries the original request once; on second failure navigates to `/login`

### Cloudinary Upload Strategy

All uploads use Multer's `memoryStorage` — files are never written to disk. The raw `Buffer` is piped directly to Cloudinary via `upload_stream`. On any error after Cloudinary upload but before successful MongoDB write, the uploaded files are deleted from Cloudinary to prevent orphaned assets.

---

## Security Architecture

| Layer | Mechanism |
|-------|-----------|
| Transport | HTTPS in production; `secure: true` on cookies |
| Token storage | httpOnly cookies — inaccessible to JavaScript |
| Token content | Access token: `{id, name, role, email}`; Refresh token: `{id, jti}` |
| Refresh token storage | Hashed with bcrypt before writing to MongoDB |
| Token uniqueness | Each refresh token has a UUID (JTI) stored in the DB slot |
| Revocation | Individual or all slots cleared on logout |
| Concurrent rotation | In-process lock + atomic `findOneAndUpdate` with JTI guard |
| Account security | Progressive lockout → permanent block → Admin reset |
| Role enforcement | Backend middleware on every protected route; Angular `RoleGuard` on routes |
| File validation | MIME type + extension both checked before upload |
| CORS | Explicit allowlist; `credentials: true` |
