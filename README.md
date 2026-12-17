# AccessGuard — Role-Based Access Control (Admin vs User)

A full-stack **React + Node.js/Express + SQLite** application demonstrating role-based access control (`admin` vs `user`) enforced on **both the client and the server**.

## Architecture

- **Backend (`server/`)**:
  - `src/routes/` — Express route definitions (`authRoutes.js`, `userRoutes.js`, `adminRoutes.js`)
  - `src/controllers/` — Validation, auth, user notes, and admin management logic
  - `src/middleware/` — JWT verification (`authenticate`), role checks (`authorizeRoles`), and error handling
  - `src/db/` — SQLite (`node:sqlite`) schema initialization and parameterized queries (`userModel.js`, `noteModel.js`, `auditModel.js`)
  - `src/config/env.js` — Strict environment variable validation (no hardcoded secrets)
- **Frontend (`client/`)**:
  - `src/context/AuthContext.jsx` — Session verification via `/api/auth/me`
  - `src/components/ProtectedRoute.jsx` — Client route protection for authenticated users and `allowedRoles={['admin']}`
  - `src/pages/` — `LoginPage`, `RegisterPage`, `DashboardPage`, `ProfilePage`, `AdminPage`, `UnauthorizedPage` (`403`)

## Security Highlights

- **Password hashing**: `bcryptjs` (cost factor 12); password hashes are never returned by API queries.
- **No hardcoded secrets**: `JWT_SECRET` and seed credentials are loaded strictly from `.env`.
- **Server-side authorization**: Every protected endpoint verifies the JWT and checks the user's live `role` and `is_active` status from SQLite.
- **Privilege escalation protection**: Public `/api/auth/register` always assigns the `user` role, ignoring any client-provided `role`.
- **IDOR & self-lockout prevention**: Personal notes are scoped by `user_id` on the server; admins cannot demote, disable, or delete their own account.
- **Audit logging**: Registrations, logins, failed logins, role changes, and blocked `403` access attempts are recorded for admin review.

## Setup & Running Locally

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and set a strong `JWT_SECRET` (plus optional seed credentials):

```powershell
Copy-Item server/.env.example server/.env
```

### 2. Install Dependencies

```powershell
cd server
npm install
cd ../client
npm install
```

### 3. Optional: Seed Initial Admin & User Accounts

After setting `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, and `SEED_USER_PASSWORD` in `server/.env`:

```powershell
cd server
npm run seed
```

### 4. Start Backend & Frontend

Terminal 1 (API on port `5000`):

```powershell
cd server
npm run dev
```

Terminal 2 (React app on port `5173`):

```powershell
cd client
npm run dev
```

### 5. Run Automated Tests

```powershell
cd server
npm test
```
