# API Documentation — Smart Resume Analyzer and Job Matching Platform

**Base URL:** `http://localhost:5000/api`  
**Auth Header:** `Authorization: Bearer <jwt_token>`  
**Content Type:** `application/json` (except PDF upload which uses `multipart/form-data`)

---

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server & PostgreSQL connectivity check |

---

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | Public | `{ full_name, email, password, role: "candidate" \| "recruiter", company_name? }` | Register a candidate or recruiter. `admin` role is strictly rejected. |
| POST | `/auth/login` | Public | `{ email, password }` | Authenticate and return JWT + user object |
| GET | `/auth/me` | JWT | — | Return current user, role profile, and unread notification count |

---

## Candidate (`/api/candidate`) — Role: `candidate`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/candidate/dashboard` | Dashboard KPIs, latest analysis, skill chart, best matches, recent applications, and alerts |
| GET | `/candidate/profile` | Fetch candidate profile and normalized skills |
| PUT | `/candidate/profile` | Update profile, skills, education, work experience, and recalculate matches |
| GET | `/candidate/saved-jobs` | List saved jobs with match scores |
| POST | `/candidate/saved-jobs/:jobId` | Toggle save/unsave for a job |

---

## Resumes (`/api/resumes`)

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| POST | `/resumes/upload` | `candidate` | Upload PDF (`resume` field, max 5 MB), validate `%PDF-`, extract text, analyze, and update job matches |
| GET | `/resumes` | `candidate` | List all uploaded resumes with analysis reports |
| GET | `/resumes/:id` | `candidate` / `recruiter` / `admin` | Get detailed extracted data (recruiters limited to applicants of their jobs) |
| GET | `/resumes/:id/download` | `candidate` / `recruiter` / `admin` | Download original PDF file |
| PUT | `/resumes/:id` | `candidate` | Edit extracted details and trigger re-analysis + match recalculation |
| PATCH | `/resumes/:id/primary` | `candidate` | Set resume as primary and sync skills |
| DELETE | `/resumes/:id` | `candidate` | Delete resume record and stored PDF |

---

## Jobs (`/api/jobs`)

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| GET | `/jobs/categories` | Public | List active job categories |
| GET | `/jobs` | Public / Optional JWT | Browse/search/filter published jobs (`search`, `category_id`, `location`, `employment_type`, `skill`, `sort=match_desc\|newest\|salary_desc`, `page`, `limit`) |
| GET | `/jobs/:id` | Public / Optional JWT | Get full job description; candidates also receive computed match breakdown |
| GET | `/jobs/:id/match` | `candidate` | Compute and persist weighted match breakdown for a job |
| POST | `/jobs` | `recruiter` | Create a job posting; publishing triggers match calculation & notifications |
| PUT | `/jobs/:id` | `recruiter` (owner) / `admin` | Update a job posting and recalculate matches |
| PATCH | `/jobs/:id/status` | `recruiter` (owner) / `admin` | Change status (`draft`, `published`, `closed`) |
| DELETE | `/jobs/:id` | `recruiter` (owner) / `admin` | Delete a job posting |

---

## Recruiter (`/api/recruiter`) — Role: `recruiter`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/recruiter/dashboard` | KPIs, match score distribution buckets, jobs summary, recent applications |
| GET | `/recruiter/profile` | Fetch recruiter & company profile |
| PUT | `/recruiter/profile` | Update recruiter & company profile |
| GET | `/recruiter/jobs` | List recruiter's own jobs (`status`, `search`) |
| GET | `/recruiter/jobs/:jobId/applicants` | List applicants with match breakdowns (`status`, `min_score`, `search`, `sort`) |

---

## Applications (`/api/applications`)

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| POST | `/applications` | `candidate` | Apply for a published job (`{ job_id, resume_id?, cover_letter? }`) |
| GET | `/applications/my` | `candidate` | List candidate's applications (`status?`) |
| PATCH | `/applications/:id/status` | `recruiter` (owner) / `admin` | Update status (`applied`, `under_review`, `shortlisted`, `interview`, `rejected`, `hired`) and `recruiter_notes` |

---

## Notifications (`/api/notifications`) — Authenticated

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/notifications` | List authenticated user's notifications (`limit`, `unread=true`) |
| PATCH | `/notifications/read-all` | Mark all unread notifications as read |
| PATCH | `/notifications/:id/read` | Mark single notification as read |
| DELETE | `/notifications/:id` | Delete a notification |

---

## Administrator (`/api/admin`) — Role: `admin`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/admin/dashboard` | Platform KPIs, jobs by category, applications by status, recent activity |
| GET | `/admin/users` | List users (`role`, `status`, `search`) |
| PATCH | `/admin/users/:id/status` | Activate/deactivate a user (`{ is_active: boolean }`) |
| GET | `/admin/jobs` | View all job postings (`status`, `search`) |
| GET | `/admin/categories` | List all job categories |
| POST | `/admin/categories` | Create a job category |
| PUT | `/admin/categories/:id` | Update a job category |
| DELETE | `/admin/categories/:id` | Delete a job category |
| GET | `/admin/settings` | List platform settings |
| PUT | `/admin/settings` | Update settings (`matching_weights` must sum to 100) |
| GET | `/admin/activity-logs` | Fetch platform audit logs (`limit`) |

---

## Real-Time Socket.IO Events

- **Connection:** Pass JWT via `auth: { token }` during handshake.
- **Rooms:** Server authenticates the token and places the socket in `user:<userId>`. Users only receive notifications intended for them.
- **Event `notification:new`:** Emitted whenever a notification is persisted (new application received, application status changed, candidate shortlisted, or matching job published).
