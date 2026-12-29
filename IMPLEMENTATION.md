# Better Auth API Implementation Documentation

## 1. Overview

This project is a Next.js API that provides email/password authentication, bearer and JWT token support,
user profiles, role-based authorization, user administration, database health, and OpenAPI documentation.

The implementation uses a layered structure:

1. **HTTP routes** receive Next.js requests and define public or protected access.
2. **Route middleware** validates authentication and roles, parses JSON bodies, and formats responses.
3. **Application use cases** validate input and coordinate business rules.
4. **Gateways** translate use-case calls into Better Auth API calls.
5. **Infrastructure** creates the Better Auth instance and PostgreSQL connection.

## 2. Technology and Library Stack

| Library / tool | Version in package | Purpose |
|---|---:|---|
| Next.js | `^16.5.3` | Application framework and API routes |
| React | `^19.3.1` | React runtime for the API documentation page |
| Better Auth | `^1.7.32` | Registration, login, sessions, logout, bearer support, JWT support, and admin operations |
| PostgreSQL (`pg`) | `^8.23.1` | PostgreSQL database connection and health query |
| Zod | `^4.6.7` | Request validation and strict object parsing |
| Swagger UI React | `^5.36.0` | Browser-based API documentation |
| `next-swagger-doc` | `^0.5.0` | Swagger-related dependency used by the project setup |

Node.js packages are managed through `package.json`. There is no separate ORM; database access is handled
by Better Auth and the PostgreSQL `Pool` from `pg`.

## 3. Project Structure

- `app/api/v1/` contains custom JSON API routes.
- `app/api/auth/[...all]/route.js` exposes Better Auth's native handler.
- `app/api/openapi/route.js` serves the OpenAPI document.
- `app/api-docs/page.js` renders Swagger UI.
- `app/api/health/route.js` checks PostgreSQL connectivity.
- `src/interface/http.js` contains shared route authentication and error handling.
- `src/application/` contains use cases and Zod validation schemas.
- `src/infrastructure/` contains Better Auth configuration and gateway adapters.
- `src/domain/` contains roles and application errors.
- `src/container.js` creates the application services.
- `lib/swagger.js` defines the OpenAPI document.
- `lib/databaseconnect.js` and `src/dbconnect.js` create PostgreSQL connection pools.

## 4. Configuration

Copy `.env.example` to `.env` and configure:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth |
| `BETTER_AUTH_URL` | Base URL of the Better Auth application |

Example:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DATABASE_NAME"
BETTER_AUTH_SECRET="your-long-random-secret"
BETTER_AUTH_URL="http://localhost:3001"
```

Do not commit real credentials or secrets.

## 5. Database Setup

Install dependencies and create the database:

```bash
npm install
createdb betterauth
```

Run Better Auth migrations:

```bash
npm run migrate
```

The migration script invokes:

```bash
npx auth@latest migrate --config src/infrastructure/auth.js
```

Start the development server:

```bash
npm run dev
```

The default server URL is `http://localhost:3001`.

## 6. Better Auth Configuration

The main Better Auth setup is in `src/infrastructure/auth.js`.

### Database

- Uses a PostgreSQL `Pool` from `pg`.
- Reads `DATABASE_URL` from the environment.
- Reuses `globalThis.pgPool` during development to avoid creating duplicate pools.

### Authentication

- Email/password authentication is enabled.
- The minimum password length is 8 characters.
- Better Auth sessions expire after 7 days.
- Session age is updated after 1 day.

### Profile fields

Two optional fields are added to the Better Auth user:

- `phone`
- `address`

### Plugins

The configuration enables:

- **Bearer plugin**: accepts bearer tokens for protected API requests.
- **JWT plugin**: creates JWT access tokens that expire after 15 minutes.
- **Admin plugin**: provides role, user listing, ban, unban, and role-management operations.

## 7. Roles and Authorization

The project defines three roles in `src/domain/roles.js`:

- `user`
- `manager`
- `admin`

Access control statements are configured in `src/infrastructure/auth.js`.

| Operation | Access |
|---|---|
| Registration | Public |
| Login | Public |
| Refresh | Public with a valid refresh token |
| Logout | Valid bearer token required |
| Profile read/update | Authenticated user |
| Role list | `admin` or `manager` |
| List users | `admin` or `manager` |
| Set role or ban status | Admin route |

`src/interface/http.js` enforces access through the shared `route()` wrapper:

1. Public routes skip session and role checks.
2. Protected routes require a bearer token or Better Auth session cookie.
3. The Better Auth session is loaded with `auth.api.getSession()`.
4. If a JWT bearer token cannot be loaded as a session, the implementation attempts JWT verification.
5. The user's role is checked against the route's allowed roles.

## 8. Token and Session Flow

### Login

Login calls Better Auth's `signInEmail` API.

The application receives:

- a Better Auth session token;
- a user object.

It then calls `getToken` with the session as a bearer credential and returns:

- `accessToken`: short-lived JWT access token;
- `refreshToken`: Better Auth session token;
- `token`: the same JWT access token for compatibility;
- `user`: the signed-in user.

### Protected API request

Send the access or refresh token according to the endpoint:

```http
Authorization: Bearer <token>
```

The route wrapper checks for the Better Auth session cookie or a bearer header. Bearer and session
authentication are then resolved through Better Auth.

### Refresh

The refresh endpoint accepts:

```json
{
  "refreshToken": "<session-refresh-token>"
}
```

It validates the session and creates a new JWT access token. The refresh token remains unchanged.

### Logout

The logout endpoint reads a bearer refresh token from the `Authorization` header and passes it to
Better Auth's `signOut` API.

## 9. Request Validation

Zod schemas are defined in `src/application/schemas.js`.

| Schema | Rules |
|---|---|
| `registerSchema` | Name 1–100 characters, valid email, password 8–128 characters |
| `loginSchema` | Valid email, password 1–128 characters |
| `refreshTokenSchema` | Non-empty trimmed refresh token |
| `profileSchema` | Strict object; name 1–100 characters; optional phone up to 30 characters; optional address up to 200 characters |
| `updateUserSchema` | Strict object; optional `role` and `banned`; at least one field must be supplied |

Unknown fields are rejected by strict Zod objects. Zod validation errors return HTTP 400.

## 10. Response and Error Format

Successful responses use:

```json
{
  "data": {}
}
```

If no value is returned, `data` is `null`.

Errors use:

```json
{
  "error": "Error message"
}
```

| Status | Meaning |
|---|---|
| `400` | Invalid JSON or Zod validation failure |
| `401` | Missing or invalid authentication |
| `403` | Authenticated user has insufficient role |
| `500` | Unexpected server error |

## 11. API Routes

### Authentication

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register an email/password user |
| `POST` | `/api/v1/auth/login` | Public | Sign in and receive access/refresh tokens |
| `POST` | `/api/v1/auth/logout` | Bearer refresh token | End the current session |
| `POST` | `/api/v1/auth/refresh` | Public with refresh token in body | Generate an access token |
| `GET`, `POST` | `/api/auth/*` | Better Auth native handler | Exposes Better Auth endpoints |

The Better Auth native sign-up and sign-in examples use `/api/auth/sign-up/email` and
`/api/auth/sign-in/email`.

### Profile

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/profile` | Authenticated | Return the current session user |
| `PATCH` | `/api/v1/profile` | Authenticated | Update name, phone, or address |

Profile update body:

```json
{
  "name": "Asha",
  "phone": "9800000000",
  "address": "Kathmandu"
}
```

### Roles

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/roles` | `admin` or `manager` | Return available role names |

### Administration

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/admin/users` | `admin` or `manager` | List up to 100 users |
| `PATCH` | `/api/v1/admin/users/:id` | Route role configuration | Set role or ban status |

The user update body may contain:

```json
{
  "role": "manager",
  "banned": true
}
```

`role` must be `user`, `manager`, or `admin`. A user cannot change their own account through the
application use case.

## 12. OpenAPI and Swagger

The OpenAPI document is defined manually in `lib/swagger.js` and returned by:

- `GET /api/openapi`
- Swagger UI at `/api-docs`

Swagger UI uses bearer authentication and persists authorization in the browser.

Use the access token returned by login with Swagger's **Authorize** control. Enter the token without
the `Bearer ` prefix.

## 13. Database Health

`GET /api/health` runs:

```sql
SELECT NOW() AS current_time, current_database() AS db_name
```

Success returns HTTP 200 with connection and database details.
Failure returns HTTP 500 and marks the database as disconnected.

## 14. Administrative Setup

After registering a user, assign its first admin role directly in PostgreSQL:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'asha@example.com';
```

The user should log out and log in again after the role changes so that the role is present in the
new session.

## 15. Quick Verification

Register:

```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Asha\",\"email\":\"asha@example.com\",\"password\":\"secret123\"}"
```

Login:

```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"asha@example.com\",\"password\":\"secret123\"}"
```

Call a protected route:

```bash
curl http://localhost:3001/api/v1/profile \
  -H "Authorization: Bearer <access-token>"
```
