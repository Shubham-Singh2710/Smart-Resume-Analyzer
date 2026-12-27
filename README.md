# Smart Resume Analyzer and Job Matching Platform

**Project Name:** SkillMatch Pro — Smart Resume Analyzer and Job Matching Platform  
**Assigned To:** Shubham Singh (SRIMT Project Assignment)

A full-stack SaaS-style recruitment and resume analytics platform built with **React, Vite, Tailwind CSS, Node.js, Express, PostgreSQL (`pg`), and Socket.IO**.

---

## Core Features

### Candidate
- Register and sign in securely with JWT authentication.
- Upload PDF resumes (validated by file extension, MIME type, size limit, and `%PDF-` magic header).
- Automatic PDF text extraction capturing contact info, skills, education, work experience, and certifications without fabricating absent data.
- Edit extracted resume details and trigger immediate re-analysis and match recalculation.
- Resume quality report covering technical skill coverage, profile completeness, missing sections, and improvement suggestions.
- Browse, search, filter, and save published jobs sorted by match percentage, date, or salary.
- Detailed weighted match breakdown (matched/missing required skills, matched preferred skills, recommended skills, education and experience compatibility).
- Apply for jobs, track application status in real time, and receive Socket.IO notifications.

### Recruiter
- Register and manage company profile details.
- Create, edit, publish, close, and delete job postings with required skills, preferred skills, qualification criteria, experience range, salary, and deadline.
- View applicants ranked by weighted match score, filter by minimum score and status, and inspect extracted candidate resumes and match breakdowns.
- Download candidate PDF resumes securely (restricted strictly to applicants of the recruiter's own jobs).
- Shortlist, schedule interviews, hire, or reject candidates with notes and instant real-time notifications.

### Administrator
- Platform analytics dashboard with total users, candidates, recruiters, jobs, resumes, and applications.
- Activate or deactivate user accounts (cannot self-deactivate).
- Moderate all job postings across the platform.
- Full CRUD management for job categories.
- Configure platform settings including matching weights (enforced to sum to 100%), max upload size, registration toggles, and job notification threshold.
- Audit platform activity logs.

---

## Weighted Job Matching Engine

All candidate-job match scores are calculated deterministically out of **100**:

| Factor | Default Weight |
| --- | ---: |
| Required technical skills (normalized) | 60% |
| Preferred skills (normalized) | 15% |
| Education compatibility | 15% |
| Experience range compatibility | 10% |

Skill names are normalized before comparison (for example `JavaScript`, `javascript`, and `JS` resolve to `javascript`; `React.js`, `ReactJS`, and `React` resolve to `react`; `postgres` and `PostgreSQL` resolve to `postgresql`).

---

## Project Structure

```text
Smart resume analyzer and job Matching Platform/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, PostgreSQL pool (db.js)
│   │   ├── controllers/     # Route handlers by domain
│   │   ├── db/              # migrate.js, seed.js
│   │   ├── middleware/      # auth, RBAC, multer upload, validation, errors
│   │   ├── routes/          # Modular REST API routes
│   │   ├── services/        # PDF parser, weighted matcher, notifications, profile
│   │   ├── sockets/         # Authenticated Socket.IO rooms
│   │   ├── utils/           # Skill catalog/normalization, education ranks, errors
│   │   ├── validators/      # express-validator rules
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Unit & API tests (node:test + supertest)
│   ├── uploads/             # Stored PDF resumes (gitignored)
│   ├── .env.example
│   └── package.json
├── database/
│   ├── schema.sql           # Complete PostgreSQL schema
│   └── migrations/          # Versioned SQL migration files
├── docs/
│   └── API.md               # Complete REST & Socket.IO API documentation
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT interceptor
│   │   ├── components/      # Reusable UI, MatchBreakdown, SkillInput, ProtectedRoute
│   │   ├── context/         # AuthContext, SocketContext, ToastContext
│   │   ├── layouts/         # Responsive DashboardLayout with sidebar & bell menu
│   │   ├── pages/           # public, auth, candidate, recruiter, admin, shared
│   │   └── utils/           # Date, salary, badge, role helpers
│   ├── .env.example
│   └── package.json
└── .env.example
```

---

## PostgreSQL Setup

### Option A: Local PostgreSQL
1. Install PostgreSQL 14+ and ensure the service is running.
2. Create the database:
   ```sql
   CREATE DATABASE smart_resume_platform;
   ```
3. Configure `backend/.env` with your local credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=smart_resume_platform
   DB_USER=postgres
   DB_PASSWORD=your_secure_password_here
   DB_SSL=false
   ```

### Option B: Cloud PostgreSQL (Neon / Supabase / Render)
1. Provision a PostgreSQL database and copy its connection URI.
2. Configure `backend/.env`:
   ```env
   DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
   DB_SSL=true
   ```

---

## Installation & Local Development

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your PostgreSQL credentials and a strong JWT_SECRET

npm run migrate   # Applies database/migrations/*.sql
npm run seed      # Seeds admin, recruiter, candidate, categories, skills, and sample jobs
npm run dev       # Starts API + Socket.IO on http://localhost:5000
```

> On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Default seeded accounts (change passwords in `.env` before deploying):
- **Administrator:** `admin@srimt.edu.in` / `ChangeMe@Admin2026`
- **Recruiter:** `recruiter@techcorp.example.com` / `Recruiter@123`
- **Candidate:** `candidate@srimt.example.com` / `Candidate@123`

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev       # Starts Vite dev server on http://localhost:5173
```

---

## Running Tests & Production Build

```bash
# Backend unit & API tests
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

---

## Production Deployment Notes

1. **Database:** Use a managed PostgreSQL instance (Neon, Supabase, Render, or RDS) with `DB_SSL=true`.
2. **Backend:** Deploy `backend/` on Render, Railway, or a VPS running Node.js 20+. Set `NODE_ENV=production`, a strong `JWT_SECRET` (32+ chars), `CLIENT_URL` to your deployed frontend origin, and run `npm run migrate` once after provisioning.
   - Note: For persistent PDF storage across container restarts, mount a persistent disk to `UPLOAD_DIR`.
3. **Frontend:** Deploy `frontend/` on Vercel or Netlify with build command `npm run build`, output directory `dist`, and environment variables:
   - `VITE_API_URL=https://your-backend-domain.com/api`
   - `VITE_SOCKET_URL=https://your-backend-domain.com`

---

## Documentation References
- Database schema: [database/schema.sql](database/schema.sql)
- Migrations: [database/migrations/](database/migrations/)
- REST & Socket.IO API docs: [docs/API.md](docs/API.md)
