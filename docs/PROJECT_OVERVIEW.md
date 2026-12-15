# CampusPilot — Project Overview

## What Is CampusPilot?

CampusPilot is a role-based campus management system for educational institutions. It provides a single platform where administrators, teachers, editors, and students manage academic records, user accounts, and documents through role-scoped dashboards and a secure RESTful API.

The project is a full-stack MEAN application (MongoDB, Express, Angular, Node.js) built as a production-ready system, not a demo. Every feature described here is implemented and functional in code.

---

## Problem It Solves

Managing students, staff, and academic documents across a campus typically involves multiple disconnected tools. CampusPilot replaces that fragmentation with:

- A single login system with four distinct role-scoped experiences
- Centralised student records with multi-course support
- Secure document and photo storage via Cloudinary
- Real-time analytics dashboards for administrators, editors, and teachers
- An audit trail on student records (createdBy / updatedBy)

---

## User Roles

| Role | Who They Are | What They Can Do |
|------|-------------|-----------------|
| **Admin** | Institution administrator | Full access: manage all users and students, view all dashboards, delete records, view any student's profile |
| **Editor** | Administrative staff | Create and edit student records; view all students; cannot delete |
| **Teacher** | Faculty | Create new students; complete profiles of self-registered students; view records |
| **Student** | Enrolled learner | View own profile and dashboard; self-upload documents and photos |

A new self-registered account is assigned the Student role and starts as **inactive**. An Admin must activate the account before the user can log in.

---

## Core Modules

### Authentication & Security
- Cookie-based JWT authentication with httpOnly, secure, sameSite=none cookies
- Access tokens expire in 15 minutes; refresh tokens in 30 minutes
- Automatic token rotation on every authenticated request
- Progressive login lockout: temporary 5-minute lock at 3, 6, 9 failed attempts; permanent block at 10 failures
- Multi-device session tracking: each login creates a hashed refresh-token slot with IP and User-Agent
- Change password with immediate session invalidation

### User Management (Admin)
- Create users of any role with optional profile picture
- Inline role changes (blocked if a Student record exists for that user)
- Account activation / deactivation (resets lockout state)
- Cascade delete: deleting a student-role user also deletes their Student record

### Student Management (Admin / Editor / Teacher)
- Two creation modes: direct creation (new User + Student in one transaction) or linking details to a self-registered account
- Student profile: roll number, enrollment number, DOB, gender, phone, address, guardian details
- Multiple courses per student, each with batch year and status (active / inactive / graduated)
- Supported courses: BCA, MCA, BBA, MBA
- createdBy and updatedBy fields track which staff member last modified each record

### Document & File Management
- **Legacy photos field**: stores Cloudinary image URLs as a string array
- **Documents field**: stores structured metadata (original name, URL, public ID, MIME type, format, file size, resource type, upload date)
- Students self-upload via `PUT /api/students` (no ID, uses session user)
- Staff upload via `PUT /api/students/:id` (Admin/Editor)
- Supported upload types: JPEG, PNG, WEBP (profilePic and photos fields), plus PDF (documents field)
- File size limit: 2 MB per file
- Cloudinary rollback: if the MongoDB transaction fails, uploaded files are deleted from Cloudinary

### Dashboards & Analytics
- **Admin dashboard**: total users by role, current-year course enrolments (BCA/MCA/BBA/MBA), latest users and students, students created by the logged-in admin; charts: doughnut (role split), line and polar area (course counts), meter group
- **Editor/Teacher dashboard**: total and current-year students, per-course breakdowns, recently created and updated records by the logged-in user; charts: bar and pie
- **Student dashboard**: own full profile with photo gallery and document viewer
- **Admin → Student viewer**: Admin can select any student from a searchable list and view that student's dashboard without impersonation

### Typing Lab
- Interactive typing-practice tool, desktop-only (≥ 900 px viewport)
- Five practice modes: digits, uppercase letters, lowercase letters, symbols, mixed
- Configurable time per character (0.5 – 5 seconds) and session duration (30 seconds – 10 minutes)
- Live stats: time remaining, correct count, incorrect count, accuracy percentage
- Session results: total attempts, accuracy, average response time, most missed character
- Entirely client-side; no backend dependency

### Navigation & UI
- Resizable sidebar: drag-to-resize (65 px – 300 px); collapse to icon-only mode; width persisted in localStorage
- Role-based menu: sidebar items filtered by authenticated role at runtime
- Breadcrumb navigation: driven by route `data.breadcrumb` metadata
- Light and dark themes toggled via `.my-dark` class on `<html>`; preference persisted in localStorage
- Mobile: sidebar replaced by a slide-in PrimeNG Drawer
- Speed dial: floating action button for theme toggle, settings, and logout

---

## What Is Not Implemented

- Email notifications (no SMTP/email service configured)
- Payment or fee management
- Timetable or attendance tracking
- File versioning or document approval workflows
- Automated test suite (no unit or e2e tests exist)

---

## Deployment

The project ships with a `docker-compose.yml` for running the full stack in containers. For manual deployment, the backend is a standard Express app and the frontend builds to static files (`dist/frontend/browser/`) that can be served by Nginx or any static host.
