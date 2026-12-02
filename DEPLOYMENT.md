# SilidAklat | Library Management System

Full-stack Library Management System built with **React 19 + Vite + Tailwind CSS v4 + Zustand** (frontend) and **Express + SQLite** (backend API).

## 📋 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, Tailwind CSS v4, Zustand, React Router DOM v7 |
| Backend | Express.js, SQLite (sql.js), JWT authentication, bcryptjs |
| Email | Brevo HTTPS API (password reset) |
| Styling | Tailwind CSS v4, Lucide React icons |
| Linting | Oxlint |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18 or higher
- Two terminal windows (one for API, one for frontend)

### Step 1: Install Dependencies

```bash
# Frontend (project root)
npm install

# Backend (server folder)
cd server
npm install
cd ..
```

### Step 2: Start the API Server (Terminal 1)

```bash
cd server
npm run dev
```

Server binds to `http://0.0.0.0:5000` — browse at **`http://localhost:5000`**

> **Note:** Port 5000 must be free. If a previous Node process is holding it, kill it first:
> ```bash
> # Git Bash
> taskkill //F //IM node.exe
>
> # PowerShell (as Administrator)
> Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
> ```

### Step 2.5: Configure the local API (first time only)

Copy `server/.env.example` to `server/.env` and set a long random `JWT_SECRET`.
Leave `DATABASE_URL` unset so the API uses SQLite in offline mode. This file is gitignored.

Password reset email is optional locally. Leave `BREVO_API_KEY` empty to disable it; the Forgot Password page will show "Email recovery is unavailable."

### Step 3: Start the Frontend (Terminal 2)

For **offline / classroom** mode (proxies `/api` to `http://localhost:5000`):

```bash
npm run dev:offline
```

For **online** mode (proxies `/api` to the Render API, or `VITE_API_PROXY` if set):

```bash
npm run dev
```

Frontend runs on **`http://localhost:5173`**

### Step 4: Open the App

Visit **`http://localhost:5173`** in your browser. Admin login: `admin@library.com` / `admin123`.

---

## 🔑 Default Credentials

| Email | Password | Role | Portal |
|-------|----------|------|--------|
| `admin@library.com` | `admin123` | admin | `/admin` |
| *(register yourself)* | *(your choice)* | member | `/member` |

Members register at `/register` with any email and password (min 8 characters).

---

## 🌐 Access from Other Devices (Same LAN)

The server binds to `0.0.0.0:5000`, so it's reachable from any device on the same Wi-Fi.

1. Find the host's LAN IP: run `ipconfig` → look for IPv4 Address (e.g., `192.168.1.42`)
2. Other devices visit: `http://<host-ip>:5000` (API) or `http://<host-ip>:5173` (frontend)
3. Allow port 5000 through Windows Firewall on the host:
   ```powershell
   netsh advfirewall firewall add rule name="Library API" dir=in action=allow protocol=TCP localport=5000
   ```

> **LAN only.** This does not work over the public internet unless you set up port forwarding or a tunnel (ngrok, Cloudflare Tunnel, etc.).

---

## 💾 Database

- **Offline mode:** `server/library.sqlite` (created automatically on first server run); used when `DATABASE_URL` is unset
- **Online mode:** PostgreSQL/Supabase via `DATABASE_URL` — required on free hosts because their filesystem is temporary
- **Persistence:** SQLite data survives server restarts and is gitignored
- **Seed data:** 1 admin account + 12 sample books + default settings (14-day loan period, ₱5/day fine)
- **Reset:** Delete `server/library.sqlite` and restart the server to regenerate from seed
- **Host switching:** set `VITE_API_URL` when building the frontend if your API host changes; set `CORS_ORIGIN` on the backend to your frontend domain

---

## ✉️ Password Reset Email (Brevo)

Forgot Password works for both admin and member accounts by emailing a single-use reset link. It uses Brevo's HTTPS API because Render's free tier blocks SMTP ports.

### Setup

1. Create a free account at [brevo.com](https://www.brevo.com/) (300 emails/day).
2. Verify a sender email under **Senders, Domains & Dedicated IPs**.
3. Create an API key under **SMTP & API → API Keys**.
4. Add these environment variables to `server/.env` (local) and Render:

```bash
BREVO_API_KEY=your-brevo-api-key
MAIL_FROM=your-verified-sender@example.com
MAIL_FROM_NAME=Library Management System
FRONTEND_URL=http://localhost:5173          # Vercel URL in production
RESET_TOKEN_TTL_MINUTES=30
```

5. Restart the API. If `BREVO_API_KEY` is empty, Forgot Password returns a clear "unavailable" message.

### Behavior

- Links expire after `RESET_TOKEN_TTL_MINUTES` and can be used once.
- Only a SHA-256 hash of each token is stored.
- Responses are generic, so the app does not reveal whether an email is registered.
- **Offline mode:** email recovery does not work without internet. The page shows "Email recovery is unavailable."

---

## 📡 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/health` | Health check | None |
| `POST` | `/api/auth/register` | Register new member | None |
| `POST` | `/api/auth/login` | Login (returns JWT token) | None |
| `POST` | `/api/auth/forgot-password` | Email a password reset link | None |
| `GET` | `/api/auth/reset-password/validate` | Check a reset token (`?token=`) | None |
| `POST` | `/api/auth/reset-password` | Set a new password with a reset token | None |
| `GET` | `/api/auth/me` | Verify token | Bearer |
| `GET` | `/api/books` | List books (`?q=`, `?category=`, `?available_only=true`) | None |
| `POST` | `/api/books` | Add a book | Admin |
| `PUT` | `/api/books/:id` | Edit a book | Admin |
| `DELETE` | `/api/books/:id` | Delete a book | Admin |
| `GET` | `/api/loans` | List loans (`?user_id=`, `?status=`) | Bearer |
| `POST` | `/api/loans` | Send borrow request | Member |
| `PATCH` | `/api/loans/:id` | Approve or reject request | Admin |
| `PATCH` | `/api/loans/:id/return` | Return book (computes fine if overdue) | Member/Admin |
| `GET` | `/api/users` | List all users | Admin |
| `PATCH` | `/api/users/:id` | Change user role (admin/member) | Admin |
| `PATCH` | `/api/users/me` | Update own profile | Bearer |
| `PATCH` | `/api/users/me/password` | Change own password | Bearer |
| `POST` | `/api/messages` | Send contact message | None |
| `GET` | `/api/reports` | Admin statistics dashboard | Admin |

---

## 🛑 Stop the Servers

```bash
# Git Bash
taskkill //F //IM node.exe

# PowerShell (as Administrator)
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
```

---

## 🔐 Route Access Matrix

| Route | Required Role | Who Can Access |
|-------|--------------|----------------|
| `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/books`, `/about`, `/contact` | none | Everyone |
| `/member/*` | `member` | Members only |
| `/admin/*` | `admin` | Admin only |

- **Admin portal:** `/admin` → dashboard, manage books, manage members, borrow requests, reports & settings, profile
- **Member portal:** `/member` → dashboard, browse books, my loans, my profile

---

## 🧪 Testing the API (cURL examples)

```bash
# Health check
curl http://localhost:5000/api/health

# Login as admin
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@library.com","password":"admin123"}'

# Register a member
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@library.com","password":"member1234"}'

# Request a password reset (requires Brevo env vars)
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"john@library.com"}'

# Reset the password using the token from the email
curl -X POST http://localhost:5000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"<TOKEN_FROM_EMAIL>","password":"newpassword123"}'

# List all books
curl http://localhost:5000/api/books

# List all users (admin only)
curl -H "Authorization: Bearer <YOUR_TOKEN>" http://localhost:5000/api/users

# Admin reports
curl -H "Authorization: Bearer <YOUR_TOKEN>" http://localhost:5000/api/reports
```

---

## 📁 Project Structure

```
Librar-Management-System/
├── server/                 # Express + SQLite API
│   ├── server.js           # Entry point
│   ├── db.js               # SQLite schema, seed, query helpers
│   ├── mail.js             # Brevo password-reset email sender
│   ├── routes/             # auth, books, loans, users, reports, messages
│   ├── middleware/         # JWT auth, role guard
│   ├── .env                # PORT, JWT_SECRET, DB_PATH, Brevo settings
│   └── package.json
├── src/
│   ├── api/                # Axios service layer (client, auth, books, loans, users, reports, messages)
│   ├── components/         # Reusable UI components
│   │   ├── auth/           # AuthLayout, InputField
│   │   ├── common/         # Button, ConfirmModal, Logo, ProtectedRoute
│   │   ├── layout/         # Navbar, Sidebar, Topbar, DashboardLayout, PublicLayout, Footer, PageBanner
│   │   ├── lading/         # Hero, FeatureSection, GetStartedCard, etc.
│   │   └── member/         # BookCard, LoansTable, StatCard, etc.
│   ├── pages/              # Page components
│   │   ├── admin/          # AdminDashboard, AdminBooks, AdminMembers, AdminLoans, AdminSettings, AdminProfile
│   │   ├── member/         # MemberDashboard, MemberBooks, MemberLoans, MemberProfile, BookDetails
│   │   ├── LandingPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── ResetPasswordPage.jsx
│   │   ├── BrowseBooks.jsx
│   │   ├── AboutPage.jsx
│   │   ├── ContactPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── store/              # Zustand stores (auth, book, loan, message, notification)
│   ├── config/             # navLink.js
│   ├── assets/             # Images
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── vite.config.js          # Vite + Tailwind + env-driven /api proxy (offline: localhost:5000, online: Render)
├── .env.offline            # Offline proxy target (VITE_API_PROXY)
├── .env.example pattern: server/.env.example
├── vercel.json             # SPA fallback for deployment
├── .oxlintrc.json          # Lint rules
├── package.json
└── README.md
```

---

## 🛠 Troubleshooting

| Problem | Solution |
|---------|----------|
| `EADDRINUSE: address already in use` | Kill existing node: `taskkill //F //IM node.exe` (Git Bash) or `Get-Process -Name node \| Stop-Process -Force` (PowerShell) |
| Frontend won't start (port 5173 busy) | Kill node processes, or run `npm run dev -- --port 5174` |
| "Unauthorized" on `/member/profile` | You're logged in as admin. Admins use `/admin/profile`, members use `/member/profile` |
| Can't access from other devices | Ensure host firewall allows port 5000, and use host's LAN IP (not `localhost`) |
| Data resets on restart | `library.sqlite` persists automatically. Don't delete it unless you want a fresh start |
| Forgot Password says email recovery is unavailable | Set `BREVO_API_KEY` and `MAIL_FROM` in `server/.env` (or Render), then restart the API |
| Reset email never arrives | Check the Brevo sender is verified, the API key is valid, and the recipient address is correct |

---

## 📜 License

This is a sample student project. Feel free to use and modify.
