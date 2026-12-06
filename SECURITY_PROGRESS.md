# JanSahayata AI — Security Audit & Change Progress Log

This file tracks all security audit findings, implemented fixes, verification results, and UI/UX follow-up recommendations. Update this file with a new dated entry whenever a security or functional change is made.

---

## Entry 1 — 2026-12-04: Comprehensive MERN Security Hardening

**Commit:** `1ec6f4b` (`main`)

### 1. What Was Fixed

1. **FIX 1 — Protected Railway Routes (Critical)**
   - **Problem:** `/api/railway/*` endpoints had no authentication or role/department checks.
   - **Fix:** Added `authenticateUser` and `requireRole('EMPLOYEE', 'SUPER_ADMIN')` to all routes in `server/routes/railwayRoutes.js`. Added `canAccessRailwayDepartment` in `server/controllers/complaintController.js` so `EMPLOYEE` users can only access/act on `railway` department complaints (`403` otherwise), while `SUPER_ADMIN` can access all.

2. **FIX 2 — Complaint Access Control & Public Track Endpoint (Critical)**
   - **Problem:** Complaint creation, listing, details, verification, dispute, and tracking email routes used `optionalAuth`, trusted client-supplied `citizenId`/details, and exposed full PII publicly.
   - **Fix:**
     - Replaced `optionalAuth` with `authenticateUser` in `server/routes/complaintRoutes.js` for create, list-by-citizen, get-by-id, verify-resolution, dispute, and send-tracking-email.
     - Added public `GET /api/complaints/track/:id` returning **only** `complaintId`, `status`, `department`, `createdAt`, `updatedAt`, and sanitized `progressUpdates` (no citizen name, email, phone, address, or media).
     - `createComplaint` now ignores `citizenId`, `citizenName`, `citizenEmail`, and `citizenPhone` from `req.body` and uses `req.user`.
     - `GET /api/complaints/citizen/:citizenId` ignores the URL `citizenId` for citizens and uses `req.user._id` (only `SUPER_ADMIN` may query another ID).
     - `getComplaintById`, `verifyResolution`, `disputeResolution`, and `sendComplaintTrackingEmail` enforce ownership, matching department officer, or `SUPER_ADMIN` (`403` otherwise).
     - Updated `client/src/services/api.js` (`citizenApi.trackComplaint`) and `client/src/pages/citizen/ComplaintDetails.jsx` to use the public track endpoint when unauthenticated.

3. **FIX 3 — Brute Force & OTP Safety (High)**
   - **Problem:** No rate limiting on auth/OTP routes, `failedLoginAttempts`/`lockUntil` were unused, OTPs used `Math.random()` stored in plaintext, compared with `!==`, had no attempt cap, leaked masked emails/account existence in forgot-password, and logged OTPs unconditionally.
   - **Fix:**
     - Added `server/middleware/rateLimiters.js` (`generalApiLimiter`, `authIpLimiter`, `authAccountLimiter`, `aiUserLimiter`).
     - Implemented 5-attempt / 15-minute account lockout (`failedLoginAttempts`, `lockUntil`) checked before `comparePassword` in both `loginCitizen` and `loginStaff`.
     - Updated all OTP flows (registration, forgot password, change password, dual-OTP email change) to use `crypto.randomInt(100000, 1000000)`, SHA-256 hash (`userId:otp`), `crypto.timingSafeEqual`, max 5 wrong attempts (deleting OTP on the 5th failure), and 10-minute expiry.
     - Made `forgotPasswordSendOtp` return a uniform `200` message without `maskedEmail`.
     - Restricted OTP console logging in `server/services/emailService.js` to `NODE_ENV === 'development'` and removed `previewOtp` from API responses.

4. **FIX 4 — Secrets & Safe Defaults (High)**
   - **Problem:** Hardcoded JWT fallback secret, boot-time user mutations in `db.js`, hardcoded passwords in `seed.js`, and email alias backdoor in `loginCitizen`.
   - **Fix:**
     - Created `server/config/security.js` to validate `JWT_SECRET` (missing or `< 32` chars stops server startup) and removed fallback secrets from `auth.js` and `authController.js`.
     - Removed boot-time user renaming/creation from `server/config/db.js`.
     - Updated `server/seed.js` to read passwords from env vars (`SUPER_ADMIN_PASSWORD`, `SEED_OFFICER_PASSWORD`, `SEED_CITIZEN_PASSWORD`) or generate random passwords printed once, and set `mustResetPassword: true` on seeded officers.
     - Removed `cizten@gmail.com` / `citizen@jansahayata` alias logic from `authController.js`.
     - Added `venv/`, `server/venv/`, `.venv/` to `.gitignore` (alongside `.env` and `node_modules/`).

5. **FIX 5 — Safe File Uploads (High)**
   - **Problem:** Filename regex fallback allowed arbitrary extensions with spoofed names, extensions came from `originalname`, 50MB applied to all files, no magic-byte check, and `/uploads` lacked hardening headers.
   - **Fix:**
     - Updated `server/middleware/upload.js` to allow only whitelisted MIME types, derive extensions and folders strictly from MIME type (`MIME_TO_EXT`), enforce 5MB (images), 15MB (audio), 50MB (video), max 10 files, and run `fileTypeFromFile` (`file-type`) post-upload (`validateUploadedFiles`) to reject and delete mismatched files.
     - Hardened `/uploads` static serving in `server/app.js` with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'`, and `Content-Disposition: inline` only for images/audio/video.
     - Required authentication on all upload routes and `/api/ai/transcribe`.

6. **FIX 6 — AI Endpoints & Body Size (High)**
   - **Problem:** AI routes were public and unthrottled; JSON/urlencoded body limit was `50mb`.
   - **Fix:**
     - Added `authenticateUser` and `aiUserLimiter` (20 req/hr/user) to `server/routes/aiRoutes.js`.
     - Reduced `express.json` and `express.urlencoded` limits to `1mb` in `server/app.js`.
     - Enforced 3000-character max length on complaint descriptions and AI text inputs.

7. **FIX 7 — Hardening & Token Invalidation (Medium)**
   - **Problem:** Missing `helmet`, permissive `localhost` CORS, no schema validation / NoSQL injection sanitization, raw `error.message` leaked on 500s, 7-day JWTs without revocation.
   - **Fix:**
     - Added `helmet`, strict `CLIENT_URL` CORS allowlist, `express-mongo-sanitize`, Zod validation (`server/middleware/validate.js`), generic 500 error responses, and central error handler in `server/app.js`.
     - Set JWT expiry to `2h` with `tokenVersion` on `User` checked in `authenticateUser`/`optionalAuth` and incremented on logout and password resets.
     - Updated `client/src/services/api.js`, `AuthContext.jsx`, `FirstTimePasswordResetModal.jsx`, and `ChangePasswordModal.jsx` to handle `401`/`403`/`429` and store refreshed tokens.

8. **FIX 8 — Dependencies (Low)**
   - Upgraded `multer` to `^2.0.0`, `react-router-dom` to `^7.18.7`, and ran `npm audit fix`.
   - Production audits: `0` vulnerabilities in `client/` and `0` in `server/` (`--omit=dev`). 18 moderate dev-only advisories remain in `jest`'s transitive `glob`/`minimatch` dependencies.

### 2. Verification
- `cd server && npm test`: **7/7** Jest + Supertest + `mongodb-memory-server` tests passed (`server/tests/security.test.js`).
- `cd client && npm run build`: Vite production build succeeded cleanly.

---

## Entry 2 — 2026-12-04: Security-Aligned UI/UX Updates & Login Lockout Feedback

### 1. What Changed
- **Login Attempt Warning & Live Lockout Countdown (`server/controllers/authController.js`, `client/src/pages/auth/CitizenLogin.jsx`, `client/src/pages/auth/StaffLogin.jsx`):**
  - `loginCitizen` and `loginStaff` now include `remainingAttempts`, `maxAttempts`, and `lockedUntil` on `401` / `423` responses.
  - Both Citizen and Staff login pages display a 5-dot attempt warning bar (`X attempts left before 15-min lockout`) on failed attempts and a live `MM:SS` lockout countdown timer with a quick "Reset Password" link when locked.
- **Protected Filing & AI Helpline Routes (`client/src/App.jsx`, `client/src/pages/citizen/ReportProblem.jsx`):**
  - Wrapped `/report` and `/voice-helpline` in `<ProtectedRoute allowedRoles={['CITIZEN', 'EMPLOYEE', 'SUPER_ADMIN']}>` to match the authenticated backend endpoints.
  - Updated the submission confirmation copy in `ReportProblem.jsx` to reflect public tracking vs. signed-in full details.
- **Public Track View Privacy (`client/src/pages/citizen/ComplaintDetails.jsx`):**
  - When `complaint.isPublicTrackView` is `true`, hidden empty PII/evidence/location cards and owner-only action buttons (`Confirm Resolution`, `Dispute Resolution`), replacing them with a clear "Public Status Tracking View" card and `Sign In` button.
- **3000-Character Description Limit Counters (`client/src/pages/citizen/ReportProblem.jsx`, `client/src/pages/citizen/ComplaintDetails.jsx`):**
  - Added `maxLength={3000}` and live `X / 3000` character counters on the complaint submission and edit textareas.

### 2. Verification
- `cd server && npm test`: **7/7** Jest tests passed.
- `cd client && npm run build`: Vite production build succeeded cleanly.

---

## Entry 3 — 2026-12-04: Reset Expired Lockout Counter on New Login Window

### 1. What Changed
- **Expired Lockout Reset (`server/controllers/authController.js`):**
  - When `user.lockUntil` has expired (`lockUntil <= now`), `failedLoginAttempts` and `lockUntil` are now reset to `0` / `null` before checking the password in `loginCitizen` and `loginStaff`. Previously, an expired lockout retained `failedLoginAttempts = 5`, causing a single wrong password after expiry to immediately re-lock the account.
- **Test Coverage (`server/tests/security.test.js`):**
  - Updated Test 4 to verify `remainingAttempts` decrements (`4, 3, 2, 1, 0`) and resets to `4` on the first wrong attempt after lockout expiry.

### 2. Verification
- `cd server && npm test`: **7/7** Jest tests passed.

---

## Entry 4 — 2026-12-04: Public Emergency Complaint Filing & AI Voice Helpline

### 1. What Changed
- **Emergency Complaint Filing (`server/routes/complaintRoutes.js`, `server/controllers/complaintController.js`, `server/middleware/rateLimiters.js`):**
  - Restored `optionalAuth` on `POST /api/complaints` so citizens can file emergency grievances without logging in.
  - Added `complaintCreateLimiter` (15 submissions per 15 minutes per user/IP).
  - Compensating controls preserved: when logged in, `citizenId` and `citizenDetails` are taken strictly from `req.user` (ignoring body spoofing); when unauthenticated, `citizenId` is forced to `'CITIZEN-GUEST'` (preventing attachment to any user's account); `validateUploadedFiles` (magic-byte check) and `validateBody(createComplaintSchema)` (3000-char limit) remain enforced.
- **Public AI Voice Helpline (`server/routes/aiRoutes.js`):**
  - Switched `aiRoutes.js` from `authenticateUser` to `optionalAuth` so the AI voice helpline works for emergency callers without login, while retaining `aiUserLimiter` (20 req/hr per user or IP), `validateUploadedFiles` on `/transcribe`, and 3000-char text limits.
- **Client Routes (`client/src/App.jsx`):**
  - Restored `/report` and `/voice-helpline` as public routes without `<ProtectedRoute>`.

### 2. Verification
- `cd server && npm test`: **7/7** Jest tests passed.
- `cd client && npm run build`: Vite production build succeeded cleanly.

---

## Entry 5 — 2026-12-06: Capstone Hardening, Public Tracking PII Redaction, Auth Uploads & Refactoring

### 1. What Changed
- **Atomic Complaint ID Generation (`server/models/Counter.js`, `server/models/Complaint.js`):**
  - Replaced `countDocuments() + 1` with an atomic `Counter` model using `findOneAndUpdate` with `$inc` and `upsert: true`, keyed per prefix and year (`complaint:JNS:YYYY`), eliminating race conditions and ID reuse after deletes while preserving the `PREFIX-YEAR-000001` format and unique index.
- **Public Tracking PII Redaction (`server/controllers/complaints/trackingController.js`):**
  - Added `sanitizePublicProgressMessage` to strip email addresses, phone numbers, and street/complaint addresses from public `progressUpdates` messages on `GET /api/complaints/track/:id` (keeping public lookup by complaint ID only per user preference).
- **Authenticated `/uploads` Route (`server/app.js`, `client/src/components/AuthenticatedMedia.jsx`, `Timeline.jsx`, `ComplaintDetails.jsx`, `StaffComplaintDetail.jsx`, `RailwayComplaintDetail.jsx`):**
  - Replaced public `express.static('/uploads')` with an authenticated handler (`authenticateUser`) that resolves the owning `Complaint` from stored media paths and authorizes only the complaint owner, matching department `EMPLOYEE`, or `SUPER_ADMIN` (`403` otherwise, `401` unauthenticated), while preserving `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'`, and `Content-Disposition` headers.
  - Added `AuthenticatedMedia.jsx` on the client to fetch protected `/uploads` media as Blobs with the `Authorization` header.
- **Reverse Proxy Trust & Unused Config Cleanup (`server/app.js`, `server/.env.example`):**
  - Added `app.set('trust proxy', ...)` driven by `TRUST_PROXY` (default `false` in development) so IP-based rate limiters operate accurately behind reverse proxies.
  - Removed unused `AI_SERVICE_URL` from `server/.env.example`.
- **JWT Storage Trade-off Documentation (`localStorage` vs. `httpOnly` Cookie):**
  - Kept the 2-hour JWT expiry (`JWT_EXPIRES_IN = '2h'`) and `tokenVersion` server-side revocation with `localStorage` + `Authorization: Bearer` transport rather than migrating to `httpOnly` cookies in this release (avoiding invasive cross-origin cookie/CSRF refactoring without `cookie-parser`).
  - **Trade-off:** `localStorage` is readable by same-origin JavaScript if an XSS vulnerability were introduced, whereas `httpOnly` cookies are inaccessible to JS but require CSRF tokens and `SameSite`/`Secure` cross-origin configuration. Mitigated via `helmet` security headers, strict CORS allowlisting, Zod input validation, `express-mongo-sanitize`, and 2-hour token expiry. Migrating to `httpOnly` cookies + CSRF protection is documented under Future Work.
- **Client Bundle Optimization (`client/public/`, `client/src/pages/admin/AdminHotspotMap.jsx`):**
  - Removed duplicate `geoBoundariesStates.json` (924 KB), moved `telangana_districts.json` (6.0 MB) and `geoBoundariesAllStates.json` (923 KB) to `client/public/`, and updated `AdminHotspotMap.jsx` to lazy-load `/geoBoundariesAllStates.json` via `fetch`.
  - Eliminated the `geoBoundariesAllStates` JS bundle chunk (`858.82 kB` / `305.39 kB` gzip → `0 kB` in JS bundle).
- **Modular Code Refactoring (No Behavior Change):**
  - Split `authController.js` into `server/services/authService.js` and `server/controllers/auth/` (`loginController.js`, `otpController.js`, `emailChangeController.js`).
  - Split `complaintController.js` into `server/controllers/complaints/` (`complaintHelpers.js`, `citizenComplaintController.js`, `trackingController.js`, `aiComplaintController.js`, `railwayComplaintController.js`).
  - Split `LanguageContext.jsx` into lazy-loaded `client/src/locales/*.json` files (reducing main `index.js` chunk from `978.16 kB` to `874.19 kB`).
  - Split `AdminDashboard.jsx` and `AdminHotspotMap.jsx` helper/modal/tab components into `client/src/pages/admin/components/`.
- **Seed Data, Tooling & CI (`server/seed.js`, `.gitignore`, `.github/workflows/ci.yml`):**
  - Replaced personal names and phone numbers in `server/seed.js` with fictional demo identities and `+91 90000 000xx` numbers.
  - Deleted `.agents/rules/auto-push-github.md` and added `.agents/` to `.gitignore`.
  - Added `.github/workflows/ci.yml` to run `cd server && npm test` and `cd client && npm run build` on push and pull requests.

### 2. Verification
- `cd server && npm test`: **12/12** Jest tests passed across **2 suites** (`tests/security.test.js`: 9 tests including concurrent ID uniqueness, public tracking PII redaction, and authenticated `/uploads` 401/403/200 checks; `tests/lifecycle.test.js`: 3 tests covering create → officer status update → resolve → citizen verify, citizen dispute, and role/department RBAC).
- `cd client && npm run build`: Vite production build succeeded cleanly (`index` chunk `874.19 kB` / `224.40 kB` gzip; `AdminHotspotMap` `172.55 kB` / `54.37 kB` gzip; 12 lazy locale chunks).

---

## Template for Future Entries

```markdown
## Entry N — YYYY-MM-DD: <Short Title>
- **Scope / Files:** ...
- **What Changed:** ...
- **Security Impact:** ...
- **Verification:** ...
```
