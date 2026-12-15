# CampusPilot — Feature Inventory

This document lists every implemented feature with the source files that back each one. Features are grouped by domain.

---

## Authentication

| Feature | Implementation |
|---------|---------------|
| User registration with optional profile picture | `POST /api/auth/register` → `authController.registerUser` |
| Login with httpOnly cookie tokens | `POST /api/auth/login` → `authController.loginUser` |
| Automatic refresh-token rotation on each request | `backend/middleware/authMiddleware.js` |
| Access token expiry: 15 minutes | `backend/utils/tokenHelper.js` |
| Refresh token expiry: 30 minutes | `backend/utils/tokenHelper.js` |
| Progressive lockout: temporary (3/6/9 attempts) + permanent (10 attempts) | `authController.loginUser` |
| Account inactive by default on registration | `User.status = false` default |
| Change password with immediate session invalidation | `PUT /api/auth/change-password` → `authController.changePassword` |
| Logout from current device (cookie clear + DB slot removal) | `POST /api/auth/logout` → `authController.logoutUser` |
| View all active sessions (device, IP, timestamps) | `GET /api/auth/devices` → `authController.getLoggedInDevices` |
| Revoke a specific device session | `POST /api/auth/logout-device` → `authController.logoutSpecificDevice` |
| Revoke all device sessions | `POST /api/auth/logout-devices` → `authController.logoutAllDevices` |
| Frontend 401 retry with token refresh gate | `frontend/src/app/core/interceptors/auth-interceptor.ts` |
| Toast notifications from API responses | `frontend/src/app/core/interceptors/message-interceptor.ts` |
| Global loading spinner | `frontend/src/app/core/interceptors/loading-interceptor.ts` |

---

## User Management (Admin only)

| Feature | Implementation |
|---------|---------------|
| List all users (excluding passwords) | `GET /api/users` → `userController.getAllUsers` |
| Get single user | `GET /api/users/:id` → `userController.getUser` |
| Create user (any role, optional profile pic) | `POST /api/users` → `userController.addUser` |
| Update user (name, email, role, status, profile pic) | `PUT /api/users/:id` → `userController.updateUser` |
| Change user role (blocked if Student record exists) | `PUT /api/users/update-role/:id` → `userController.updateUserRole` |
| Toggle account active/inactive (resets lockout) | `PUT /api/users/update-status/:id` → `userController.updateUserStatus` |
| Delete user with cascade (also deletes Student record if applicable) | `DELETE /api/users/:id` → `userController.deleteUser` |
| Profile picture stored and deleted from Cloudinary | `backend/utils/cloudinaryHelper.js` |
| Inline role + status edits in user list table | `frontend/src/app/features/admin/users/user-list/` |
| Column-toggle and reorderable table columns | `user-list.ts` using PrimeNG DataTable |

---

## Student Management

| Feature | Who | Implementation |
|---------|-----|---------------|
| List all students (populated with user data) | All authenticated | `GET /api/students` |
| Get single student | All authenticated | `GET /api/students/:id` |
| Create new student (User + Student in one transaction) | Admin / Editor / Teacher | `POST /api/students` → `createNewStudent` |
| Link student details to self-registered account | Admin / Editor / Teacher | `POST /api/students` (with userId) → `addStudentDetails` |
| List self-registered users without Student records | Admin / Editor / Teacher | `GET /api/students/new-registered` |
| Update student (all fields + files, transactional) | Admin / Editor | `PUT /api/students/:id` → `updateStudent` |
| Delete student (Cloudinary cleanup) | Admin only | `DELETE /api/students/:id` → `deleteStudent` |
| Multiple courses per student (course + batchYear + status) | — | `Student.courses[]` schema |
| Supported courses | — | BCA, MCA, BBA, MBA |
| Guardian name and contact | — | `Student.guardianName/guardianContact` |
| Full address (street, city, state, zip) | — | `Student.address` subdocument |
| createdBy / updatedBy audit trail | — | Stored as creator's email string |

---

## Document & File Uploads

| Feature | Implementation |
|---------|---------------|
| Upload profile pictures (JPEG, PNG, WEBP) | Multer `profilePic` field → Cloudinary `campuspilot/profile_pics/` |
| Upload legacy image photos (JPEG, PNG, WEBP) | Multer `photos` field → `Student.photos[]` string URLs |
| Upload structured documents (images + PDFs, 2 MB limit) | Multer `documents` field → `Student.documents[]` subdocuments |
| Structured document metadata | `{originalName, url, publicId, mimeType, format, size, resourceType, uploadedAt}` |
| Student self-upload documents | `PUT /api/students` (no ID) → `uploadDocuments` |
| Staff add/remove documents during edit | `PUT /api/students/:id` with `deletePhotosUrls` and `deleteDocumentIds` |
| Cloudinary deletion on update/replace | `deleteFromCloudinary` / `deleteDocumentsFromCloudinary` |
| Transactional rollback: delete Cloudinary files if DB fails | `studentController.js` try/catch blocks |
| View Documents page (search, filter, preview, download) | `frontend/src/app/features/student/view-documents/` |
| Upload Files page with Galleria preview | `frontend/src/app/features/student/upload-student-files/` |

---

## Dashboards & Analytics

| Dashboard | Data Available | Charts |
|-----------|---------------|--------|
| Admin | Total students, teachers, editors, admins; current-year per-course counts; latest 5 users and students; students created by this admin | Doughnut (role split), line (course enrolments), polar area (course enrolments), meter group |
| Editor | Total + current-year students; per-course totals and current-year; last 5 created and updated by this editor | Bar, pie |
| Teacher | Same shape as Editor dashboard scoped to teacher's records | Bar, pie |
| Student | Own full profile with photos and documents | None |
| Admin → Student Viewer | Any student's full profile data via `/api/dashboard/student/:studentId` | None |

---

## Navigation & UI

| Feature | Implementation |
|---------|---------------|
| Resizable sidebar (65 – 300 px, drag handle) | `main-layout/main-layout.ts` signals + `main-layout.scss` |
| Sidebar collapse to icon-only mode | `isCollapsed` computed signal; CSS `.sidebar-collapsed` |
| Sidebar width persisted to localStorage | `localStorage.setItem('sidebarWidth', ...)` |
| Role-based menu items (filtered per authenticated role) | `main-layout.service.ts` `setupMenuWatcher()` |
| Dynamic routerLink prefix for /common/ routes | `main-layout.service.ts` (prepends `/<role>`) |
| Breadcrumb navigation from route metadata | `shared/component/breadcrumb/breadcrumb.ts` |
| Light/dark theme toggle via `.my-dark` on `<html>` | `main-layout.service.ts` `setTheme()` |
| Theme persisted to localStorage | `localStorage.setItem('themeMode', ...)` |
| Mobile drawer sidebar | PrimeNG `p-drawer` in `main-layout.html` |
| Speed dial (theme toggle, settings, logout) | `main-layout.ts` `speedDial` signal |
| Dynamic breadcrumb service | `shared/services/breadcrumb.service.ts` |

---

## Typing Lab

| Feature | Implementation |
|---------|---------------|
| Five practice modes | `typing-practice.ts` `characterSets` map |
| Configurable character timeout (0.5 – 5 s) | `characterSeconds` property |
| Configurable session duration (30 s – 10 min) | `sessionMinutes` property |
| Live stats (time, correct, incorrect, accuracy) | Computed getters + 100 ms interval timer |
| Per-character timeout handling | `handleCharacterTimeout()` |
| Session results with most-missed character | `showResults()` using `incorrectByCharacter` map |
| Desktop-only restriction (< 900 px shows restriction screen) | `isDesktop` signal + `@HostListener('window:resize')` |

---

## Security Highlights

| Mechanism | Detail |
|-----------|--------|
| httpOnly cookies | Tokens inaccessible to JavaScript; prevents XSS token theft |
| Refresh-token hashing | Stored tokens are bcrypt-hashed in MongoDB |
| JTI (JWT ID) per refresh token | Each slot identified by a unique UUID; revocation is per-slot |
| Atomic token rotation | `findOneAndUpdate` with old JTI as filter guard prevents concurrent rotation race conditions |
| In-process rotation lock | Per-user `Map<userId, Promise>` prevents duplicate rotation from concurrent requests on a single node |
| CORS allowlist | Only `localhost:4200`, `localhost`, and `CLIENT_URL` are allowed |
| Role middleware on every protected route | No route relies solely on frontend guards |
| Account lockout | Temporary (5 min) + permanent; reset by Admin via status update |
| Cascade delete in MongoDB transactions | User + Student deleted atomically |
| File type validation | Extension + MIME type both checked in Multer filter |
