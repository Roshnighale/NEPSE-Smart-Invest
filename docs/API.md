# NEPSE Smart Invest — REST API Reference

Base URL (development): `http://localhost:5000/api`

All responses are JSON:

```json
{ "success": true,  "message": "...", "...data": "..." }
{ "success": false, "message": "Reason", "errors": [{ "field": "email", "message": "..." }] }
```

Protected routes need the header `Authorization: Bearer <token>` (the token is returned by register/login).

## Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Server and database status |

## Authentication (Phase 3)

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| POST | `/auth/register` | Public | `fullName, email, password, phone?` | 201 `{ token, user }` |
| POST | `/auth/login` | Public | `email, password` | 200 `{ token, user }` |
| GET | `/auth/me` | User | — | 200 `{ user }` |
| POST | `/auth/forgot-password` | Public | `email` | 200 generic message (same for unknown emails) |
| POST | `/auth/reset-password/:token` | Public | `password` | 200 message |

## Current user (Phase 3)

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| PATCH | `/users/me` | User | `fullName?, phone?` | 200 `{ user }` |
| PATCH | `/users/me/password` | User | `currentPassword, newPassword` | 200 `{ token, user }` (new token) |

## Dashboard (Phase 4)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/dashboard` | User | 200 `{ dashboard: { account, recentActivity } }` |

- `account`: `fullName, role, memberSince, lastLoginAt, loginCount` (logins + registration), `profileComplete`
- `recentActivity`: the user's own last 8 activity-log entries (`action, details, createdAt`), newest first. IP addresses are never returned.
- Learning progress (Phase 5) and portfolio figures (Phase 9–10) will be added to this response.

## Admin (Phase 3 — expanded in Phase 11)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/admin/overview` | Admin | 200 `{ stats: { totalUsers, admins, activeUsers } }` |

## Validation rules

| Field | Rule |
|---|---|
| fullName | 2–100 characters; letters, spaces, `.`, `'`, `-` |
| email | valid email, stored in lowercase, unique |
| password | 8–128 characters, at least one letter and one number |
| phone | optional; 10 digits starting with 9 (Nepali mobile) |

## Status codes used

| Code | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Invalid input (see `errors`) or invalid/expired reset link |
| 401 | Not logged in, wrong credentials, or expired/invalid token |
| 403 | Logged in but not allowed (wrong role or deactivated account) |
| 404 | Route or item not found |
| 409 | Duplicate (email already registered) |
| 429 | Too many requests (rate limit) |
| 500 | Server error (details hidden in production) |

## Security measures implemented

- Passwords hashed with **bcrypt** (12 rounds); never returned by the API.
- **JWT** (HS256) signed with `JWT_SECRET`, 1-day expiry; tokens issued before a password change are rejected.
- **Role-based access control**: `protect` (logged in) and `authorize('admin')` middleware.
- Role is never accepted from the client during registration or profile updates.
- **Ownership**: profile routes use the user id from the verified token only.
- **NoSQL-injection** guard removes `$` / `.` keys from body, query and params.
- **Rate limiting**: login/register 20 per 15 min; password reset 5 per hour; whole API 300 per 15 min.
- **Helmet** security headers, **CORS** restricted to `CLIENT_URL`, 100 KB JSON body limit.
- Password-reset tokens: 32 random bytes, stored as SHA-256 hash, 15-minute expiry, single use.
- Same error message for wrong email or wrong password (no account enumeration).
- Activity log for register, login, failed login, password reset/change and profile updates (auto-deleted after 180 days).
