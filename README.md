# VOC Scout Group Web Platform

Full-stack web platform for the **V.O. Chidambaram (VOC) Scout Group — Integral Coach Factory (ICF) District, Southern Railway | Bharat Scouts & Guides (Tamil Nadu State)**.

It combines a dynamic, CMS-driven public website with member and admin portals, role-based Scout ID generation, Google OAuth 2.0 sign-in, Cloudinary media storage, and a hardened Express 5 + MongoDB REST API.

---

## Features

- **Admin-Editable CMS Content:** Every page heading, text block, stat, navigation label, contact detail, and image is fetched from `/api/v1/content` and editable live from the Admin Dashboard (`/admin → Website Content & Images`).
- **Authentication & Sessions:**
  - Local login using Scout ID or email + password with role verification.
  - Standard **Google OAuth 2.0** redirect flow (`GET /api/v1/auth/google` & callback) plus ID-token endpoint.
  - MongoDB-backed JWT sessions delivered via `HttpOnly` cookie (`voc_session`) and Bearer tokens, with session listing and revocation (`/logout`, `/logout-all`, `/sessions`).
  - Role-based Scout ID prefixes generated via atomic counters:
    - `VOC-ADMIN-*` · `VOC-LEADER-*` · `VOC-SCOUT-*` · `VOC-ROVER-*` · `VOC-CUB-*`
- **Membership Applications (`/join`):** 4-step wizard with age-based section auto-selection, ICF / Southern Railway ward verification, optional photo & authenticated DOB proof uploads (`VOC-APP-YYYY-0001`), and admin approval with optional user provisioning.
- **Tech Team & Dev Team Applications (`/tech-team`, `/join-dev-team`):** Multi-role/multi-category contributor & mentor showcase with inline tech stack logos, plus a dedicated application form (`VOC-DEV-YYYY-0001`) whose approvals can auto-create live `TeamMember` profiles.
- **Events & Gallery (`/events-gallery`):** Filterable calendar with atomic RSVP capacity/duplicate enforcement, plus moderated photo/video gallery backed by Cloudinary.
- **Badges, Advancement & Hall of Fame (`/achievements`):** Track BSG progression (`Pravesh` → `Rajya Puraskar` → `Rashtrapati Award`), proficiency badge requests, and public honors list.
- **Patrol Corner & Troop Leadership (`/patrols`):** Inter-Patrol Trophy leaderboard, Troop Leader / Assistant Troop Leader banner, and patrol assignment restricted to `scout_guide` members.
- **Quartermaster & Announcements (`/resources`):** Equipment inventory, loan requests/returns with atomic stock updates, and live priority announcement ticker.
- **Responsive Modular UI:** Pure modular CSS3 (CSS custom properties, Grid, Flexbox — no Tailwind/Bootstrap) adapting across desktop, tablet, and mobile with a sticky bottom navigation bar.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 6, Vite 8, React Router 7, Axios, Lucide React, Modular CSS3 |
| **Backend** | Node.js, Express 5, TypeScript 5, Mongoose 9, Zod 4, `tsx` |
| **Database & Media** | MongoDB / MongoDB Atlas, Cloudinary (public & authenticated uploads), Multer |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, Helmet, CORS, `express-rate-limit`, CSRF Origin check |
| **Testing** | Vitest, Supertest |

---

## Project Structure

```text
voc_webpage/
├── backend/                     # No src/ folder — flat modular layout
│   ├── server.ts                # Express entrypoint (mounts routes/index.route.ts at /api/)
│   ├── config/                  # env, db (Atlas SRV DNS support), cloudinary
│   ├── controllers/             # Auth, user, content, events, gallery, badges, applications,
│   │                            # devApplications, patrols, quartermaster, announcements, team, admin
│   ├── helper/                  # Atomic ID generators, Cloudinary upload helper, pagination
│   ├── middleware/              # Auth (JWT + DB session + CSRF), RBAC, Zod validate, Multer, error
│   ├── models/                  # Mongoose schemas (User, Session, Counter, SiteContent, etc.)
│   ├── routes/                  # Centralized in routes/index.route.ts
│   ├── utils/                   # apiResponse, apiError, asyncHandler, jwt, seed
│   └── tests/                   # Vitest + Supertest API test suite
└── frontend/
    ├── index.html
    ├── vite.config.ts           # Dev server proxy (/api -> localhost:5000) & allowedHosts
    └── src/
        ├── App.tsx              # Mounts centralized AppRoutes
        ├── config/              # env, API endpoints, CMS defaultContent schema
        ├── context/             # AuthContext, ContentContext
        ├── routes/              # index.route.tsx, protected.route.tsx, admin.route.tsx
        ├── services/            # Typed Axios services per domain
        ├── components/          # Common & Admin reusable components
        ├── pages/               # Public, Portal, Member & Admin Dashboard pages
        ├── styles/              # variables, reset, global, layout, responsive
        └── types/               # Auth, CMS, domain & API types
```

---

## Getting Started

### Prerequisites
- Node.js 18+ (20+ recommended)
- MongoDB Atlas cluster or local MongoDB instance
- Cloudinary account (for image/video/document uploads)
- Google Cloud OAuth 2.0 credentials (for Google sign-in)

### 1. Configure Environment Variables

**`backend/.env`** (copy from `backend/.env.example`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/voc_scout_group
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5173/api/v1/auth/google/callback
FRONTEND_URL=http://localhost:5173

# Required only when running npm run seed on an empty database (min 10 characters each)
SEED_ADMIN_PASSWORD=your_strong_admin_password
SEED_GROUP_ADMIN_PASSWORD=your_strong_group_admin_password
SEED_LEADER_PASSWORD=your_strong_leader_password
```

**`frontend/.env`** (copy from `frontend/.env.example`):

```env
VITE_API_BASE_URL=/api/v1
```

> Using `/api/v1` routes requests through the Vite dev proxy (`vite.config.ts`) so `HttpOnly` session cookies and Google OAuth redirects stay same-origin during local development. For separate-origin production deployments, set `VITE_API_BASE_URL` to your backend URL.

### 2. Install & Run

```powershell
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
- Health check: `http://localhost:5000/api/v1/health`

### 3. Seed Initial Data (Optional)

```powershell
cd backend
npm run seed
```

`seed.util.ts` creates initial admin/leader accounts (only if missing, never overwriting existing passwords) along with sample patrols, announcements, events, equipment items, and team entries.

---

## Scripts

### Backend (`backend/package.json`)
- `npm run dev` — Start dev server with `tsx watch server.ts`
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled server (`node dist/server.js`)
- `npm run seed` — Seed initial accounts and sample data
- `npm test` — Run Vitest + Supertest API suite (targets local `voc_scout_group_test`)

### Frontend (`frontend/package.json`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check and build production bundle to `dist/`
- `npm run lint` — Run `oxlint`
- `npm run preview` — Preview production build locally

---

## API Overview (`/api/v1`)

| Prefix | Purpose |
| --- | --- |
| `/health` | Service health status |
| `/auth` | Register, login, Google OAuth, logout/logout-all, sessions, profile, password change |
| `/users` | Current user profile endpoints |
| `/content` | Dynamic CMS text/image read, update (`admin`), and Cloudinary upload (`admin`) |
| `/applications` | Public Scout membership form (rate-limited) and Admin/Leader review |
| `/dev-applications` | Public Tech Team application form and Admin/Leader review/auto-add |
| `/events` | Public calendar, authenticated atomic RSVP, Admin/Leader CRUD |
| `/gallery` | Public approved media, member uploads, Admin/Leader moderation |
| `/badges` | Badge requests, personal progress, public Hall of Fame honors, reviews |
| `/patrols` | Patrol standings, Scout-only member assignments, Troop Leadership banner |
| `/quartermaster` | Inventory items and equipment loan workflow |
| `/announcements` | Active ticker feed and Admin/Leader notice management |
| `/team` | Public contributors/mentors list and Admin CRUD |
| `/admin` | KPI stats, roster (`admin`/`scouter_leader`), user status & role management (`admin` only) |

---

## Frontend Routes

| Route | Description |
| --- | --- |
| `/` | Home hero, announcement ticker, stats, sections & upcoming events |
| `/about` | History, V.O.C. heritage, milestones, leadership & Den location |
| `/sections` | Cubs & Bulbuls, Scouts & Guides, Rovers & Rangers |
| `/patrols` | Patrol leaderboard & Troop Leadership |
| `/events-gallery` | Events calendar, RSVP & gallery lightbox |
| `/achievements` | Hall of Fame & advancement awards |
| `/travel` | Railway camp travel & concessions guide |
| `/resources` | Badge center, quartermaster desk, parent hub & eco-scouting |
| `/tech-team` | Contributors, mentors, tech stack & repo link |
| `/join-dev-team` | Dedicated Tech Team contributor application form |
| `/join` | 4-step Scout membership application wizard |
| `/login`, `/register` | Animated portal sign-in & member registration (credentials + Google OAuth) |
| `/dashboard` | Protected member dashboard |
| `/admin` | Admin & Leader dashboard (includes live CMS editor) |

---

## Security Highlights

- Explicit field allow-lists, `$set`/`$eq` operators, and `ObjectId` checks on MongoDB queries to prevent NoSQL injection and mass assignment.
- Escaped, length-bounded regex search inputs to prevent ReDoS.
- Dedicated rate limiters for global API (`300 / 15m`), authentication (`30 / 15m`), and public membership applications (`10 / hr`).
- Split per-purpose Multer uploaders enforcing strict MIME types, file counts, and byte limits (`5 MB` images/docs, `15 MB` media).
- Sensitive `dobProof` identity documents uploaded to Cloudinary with `type: 'authenticated'` signed URLs.
- Atomic MongoDB capacity & duplicate checks on event RSVPs.
- Password changes revoke all other active sessions; role and status changes require `admin` privileges and forbid self-role escalation.
- `verifySameOrigin` CSRF check on cookie-authenticated mutations.
- Public endpoints strip private data (`GET /events/:id` hides registrations for non-leaders; `GET /badges/honors` projects only public award fields).
- Google OAuth matches by `googleId` first and refuses binding an email already linked to a different Google account.
- Restricted Vite dev server `allowedHosts` (`localhost`, `127.0.0.1`, `.trycloudflare.com`).

---

## Location & Repository

- **Den Address:** Tank Bund Rd, ICF North Colony, Konnur, Chennai, Tamil Nadu 600038 (`13.101135, 80.218560`)
- **Repository:** https://github.com/hemandkumaar-u/voc_webpage
