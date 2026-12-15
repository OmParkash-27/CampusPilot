# CampusPilot

A role-based campus management system built with the MEAN stack (MongoDB, Express, Angular, Node.js). CampusPilot centralises student record management, user administration, and document storage for educational institutions.

## Live Demo

> Try with Admin credentials: `om@example.com` / `123456`

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [User Roles](#user-roles)
- [API Overview](#api-overview)
- [Documentation](#documentation)

---

## Features

- **Secure Authentication** — Cookie-based JWT with 15-minute access tokens and 30-minute refresh tokens; automatic rotation on each request; progressive lockout after 3/6/9 failed attempts; permanent block at 10 failures
- **Multi-Device Session Management** — View all active sessions by device/IP; revoke individual sessions or all sessions at once
- **Role-Based Access Control** — Four roles (Admin, Editor, Teacher, Student) enforced at both API middleware and Angular route-guard levels
- **Admin Approval Workflow** — New self-registered accounts are inactive by default; Admins activate accounts and complete student profiles
- **Student Management** — Full CRUD: create, view, edit, and delete student profiles with courses, guardian info, address, and documents; multiple course enrolments per student
- **User Management** — Admins manage all users: create, edit, change roles, toggle account status, and delete with cascade
- **Document & Photo Uploads** — Images and PDF documents stored in Cloudinary with transactional rollback; students self-upload; staff manage per student record
- **Role-Specific Dashboards** — Charts (doughnut, bar, line, polar) with enrollment stats, course-wise breakdowns, and recent activity scoped to each role
- **Admin Student Viewer** — Admins can select and view any student's dashboard without impersonation
- **Typing Lab** — Interactive typing-practice tool (desktop only); 5 modes, configurable timing, session stats
- **Resizable Sidebar** — Drag-to-resize, collapsible to icon-only mode, persisted in localStorage
- **Light & Dark Themes** — Class-based dark mode (`.my-dark` on `<html>`); persisted in localStorage
- **Responsive Design** — PrimeNG Aura theme; CSS Grid; mobile drawer navigation

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 20, Standalone Components, Angular Signals |
| UI Library | PrimeNG 20 (Aura preset), PrimeFlex 4, PrimeIcons 7 |
| Charts | Chart.js 4 (via PrimeNG) |
| Backend | Node.js, Express 5 |
| Database | MongoDB (Mongoose 8) |
| Auth | JWT (jsonwebtoken), bcryptjs, cookie-parser |
| File Storage | Cloudinary (multer memory storage) |
| Logging | Winston, winston-daily-rotate-file |
| Containerisation | Docker, docker-compose |

---

## Prerequisites

- **Node.js** ≥ 18.x
- **npm** ≥ 9.x
- **MongoDB** ≥ 6.x (local or Atlas)
- **Cloudinary** account (free tier works)
- **Angular CLI** ≥ 20.x (`npm install -g @angular/cli`)

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/OmParkash-27/CampusPilot.git
cd CampusPilot
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

```bash
cd ../frontend
npm install
```

### 4. Configure environment variables

```bash
# Backend
cd ../backend
cp .env.development .env.development.local   # never commit secrets
# Edit .env.development with your values (see Environment Variables section)
```

---

## Environment Variables

Create `backend/.env.development` (development) and `backend/.env.production` (production).

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/campuspilot` |
| `JWT_SECRET` | Secret for signing JWTs | long random string |
| `CLIENT_URL` | Allowed CORS origin in production | `https://yourdomain.com` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | from your Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary API key | from your Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | from your Cloudinary dashboard |

> **Never commit `.env.*` files containing real secrets.**

---

## Running the Application

### Development

```bash
# Terminal 1 — Backend (runs on http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (runs on http://localhost:4200)
cd frontend
npm start
```

### Production

```bash
# Backend
cd backend
npm run start:prod

# Frontend — build then serve via your web server
cd frontend
npm run build        # output: dist/frontend/browser/
```

### Docker (full stack)

```bash
# From the project root
docker compose up --build
```

---

## Project Structure

```
CampusPilot/
├── backend/
│   ├── config/          # DB and Cloudinary configuration
│   ├── controllers/     # Route handler logic
│   ├── middleware/       # Auth, role, upload, logging, error handlers
│   ├── models/          # Mongoose schemas (User, Student)
│   ├── routes/          # Express route definitions
│   ├── utils/           # Token, Cloudinary helpers, cleanup tasks
│   ├── logs/            # Winston rotating log files
│   └── server.js        # Express app entry point
│
├── frontend/
│   └── src/app/
│       ├── app.routes.ts
│       ├── app.config.ts
│       ├── core/        # Models, services, interceptors, guards
│       ├── features/    # Role-scoped feature modules
│       │   ├── admin/
│       │   ├── editor/
│       │   ├── teacher/
│       │   ├── student/
│       │   ├── common/  # Shared student CRUD components
│       │   └── typing-lab/
│       ├── main-layout/ # App shell, sidebar, header
│       ├── pages/       # Home, About, Contact, Login
│       └── shared/      # Reusable dialogs, breadcrumb, etc.
│
├── docs/
│   ├── PROJECT_OVERVIEW.md
│   ├── FEATURES.md
│   ├── INSTALLATION.md
│   └── ARCHITECTURE.md
├── AGENTS.md
└── docker-compose.yml
```

---

## User Roles

| Role | Key Permissions |
|------|----------------|
| **Admin** | Full access: manage all users, all students, view all dashboards, delete records |
| **Editor** | Create & edit students; view all student records; no delete |
| **Teacher** | Create new students; add details to self-registered students; view records |
| **Student** | View own profile & dashboard; self-upload documents |

---

## API Overview

| Prefix | Description |
|--------|-------------|
| `POST /api/auth/register` | Self-registration |
| `POST /api/auth/login` | Login |
| `GET /api/auth/profile` | Current user profile |
| `PUT /api/auth/change-password` | Change password |
| `GET /api/auth/devices` | List active sessions |
| `POST /api/auth/logout-device` | Revoke one session |
| `POST /api/auth/logout-devices` | Revoke all sessions |
| `GET /api/users` | List users (Admin) |
| `POST /api/users` | Create user (Admin) |
| `GET /api/students` | List all students |
| `POST /api/students` | Create student (Admin/Editor/Teacher) |
| `PUT /api/students/:id` | Update student (Admin/Editor) |
| `DELETE /api/students/:id` | Delete student (Admin) |
| `GET /api/dashboard/admin` | Admin stats & charts |
| `GET /api/dashboard/editor` | Editor stats & charts |
| `GET /api/dashboard/teacher` | Teacher stats & charts |
| `GET /api/dashboard/student` | Student own profile |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full API reference.

---

## Documentation

| File | Contents |
|------|----------|
| [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) | High-level project description |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Detailed feature inventory |
| [`docs/INSTALLATION.md`](docs/INSTALLATION.md) | Full setup guide |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Technical architecture & API reference |
| [`AGENTS.md`](AGENTS.md) | Guide for AI coding assistants |
