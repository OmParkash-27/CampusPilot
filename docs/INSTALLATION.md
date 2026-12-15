# CampusPilot — Installation Guide

## Prerequisites

| Tool | Minimum Version | Purpose |
|------|----------------|---------|
| Node.js | 18.x | Backend runtime and Angular CLI |
| npm | 9.x | Package management |
| MongoDB | 6.x | Database (local or Atlas) |
| Angular CLI | 20.x | Frontend tooling |
| Cloudinary account | Free tier | File and image storage |

Install Angular CLI globally if not already installed:
```bash
npm install -g @angular/cli@latest
```

---

## 1. Clone the Repository

```bash
git clone https://github.com/OmParkash-27/CampusPilot.git
cd CampusPilot

# If working on the modern-changes branch:
git checkout modern-changes
```

---

## 2. Backend Setup

### Install dependencies

```bash
cd backend
npm install
```

### Create environment files

The backend reads environment variables from a file named `.env.<NODE_ENV>`.

```bash
# Copy the template (create one if it does not exist)
cp .env.development .env.development.local 2>/dev/null || touch .env.development
```

Populate `.env.development` with the following keys — **never commit files containing real values**:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/campuspilot
JWT_SECRET=replace_with_a_long_random_secret_string
CLIENT_URL=http://localhost:4200

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

For production, create `.env.production` with the same keys and production values.

### Obtaining Cloudinary credentials

1. Create a free account at <https://cloudinary.com>
2. Open the **Dashboard** — the Cloud name, API Key, and API Secret are shown at the top
3. The app uses two folders inside your Cloudinary media library:
   - `campuspilot/profile_pics/` — user profile pictures
   - `campuspilot/student_doc/` — student photos and documents

---

## 3. Frontend Setup

### Install dependencies

```bash
cd ../frontend
npm install
```

### Configure the API URL

Edit `frontend/src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api'
};
```

For production, edit `frontend/src/environments/environment.production.ts`:
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://your-backend-domain.com/api'
};
```

---

## 4. Running in Development

Open two terminal windows:

**Terminal 1 — Backend**
```bash
cd backend
npm run dev
# Server starts on http://localhost:5000
# Logs written to backend/logs/
```

**Terminal 2 — Frontend**
```bash
cd frontend
npm start
# Dev server starts on http://localhost:4200
# Hot-reload enabled
```

Navigate to `http://localhost:4200`. The app redirects to `/home`.

---

## 5. First-Time Login

A user with Admin privileges must exist before the system is usable. Options:

**Option A — Use the demo account** (if the database was seeded):
- Email: `om@example.com`
- Password: `123456`

**Option B — Seed directly in MongoDB**:
1. Register a new account via the UI
2. Open MongoDB (Compass or `mongosh`)
3. Update the user document:
   ```js
   db.users.updateOne(
     { email: "your@email.com" },
     { $set: { role: "admin", status: true, permanentlyBlocked: false } }
   )
   ```

---

## 6. Building for Production

```bash
# Backend (runs as-is with NODE_ENV=production)
cd backend
npm run start:prod

# Frontend — produces static files
cd frontend
npm run build
# Output: frontend/dist/frontend/browser/
# Serve this folder with Nginx, Apache, or any static host
```

---

## 7. Docker Deployment

A `docker-compose.yml` is provided at the project root.

```bash
# From the project root
docker compose up --build

# Services started:
#   backend  → http://localhost:5000
#   frontend → http://localhost:80  (via Nginx)
```

Required before running: ensure your environment variables are available to the Docker build. The recommended approach is a `.env.docker` file or Docker secrets — do not hard-code values in `docker-compose.yml`.

---

## 8. Useful Scripts

### Backend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with nodemon, `NODE_ENV=development` |
| `npm start` | Start with Node.js, `NODE_ENV=development` |
| `npm run start:prod` | Start with Node.js, `NODE_ENV=production` |

### Frontend

| Command | Description |
|---------|-------------|
| `npm start` | Serve with hot-reload on port 4200 |
| `npm run build` | Production build to `dist/` |
| `npm run watch` | Development watch build |
| `npm test` | Run Karma unit tests |

---

## 9. Troubleshooting

| Problem | Likely Cause | Fix |
|---------|-------------|-----|
| `MongoDB connection failed` | Wrong `MONGO_URI` | Verify the connection string; check MongoDB is running |
| `CORS not allowed` | Frontend URL not in allowlist | Ensure `CLIENT_URL` matches the exact origin including protocol and port |
| Cloudinary upload fails | Missing or wrong credentials | Double-check `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Angular CLI not found | Not installed globally | `npm install -g @angular/cli@latest` |
| `JWT_SECRET` error on startup | Missing env variable | Add `JWT_SECRET` to your `.env.development` file |
| Login succeeds but dashboard 403 | Account inactive | An Admin must set `status: true` on the user document |
