# Application Execution Flow

This document explains where the application starts, what `npm run dev` executes, how Next.js selects routes, and how a request moves through the project.

## 1. Start command

The project `package.json` contains:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}
```

When you run:

```bash
npm run dev
```

`npm` executes the `dev` script, which runs:

```bash
next dev
```

The command is run from the project root:

```text
better-auth-api/
```

The Next.js CLI:

1. Reads the project root.
2. Finds the App Router directory at `app/`.
3. Loads JavaScript/JSX modules as routes or UI components are requested.
4. Starts the development HTTP server.
5. Watches source files and recompiles routes on demand.
6. Handles browser/API requests through the Next.js server.

The development server's normal default URL is:

```text
http://localhost:3000
```

The script does not contain `-p 3001`, and there is no `PORT` setting in the current `.env`. Therefore, `npm run dev` does not explicitly start on port `3001`.

The current `.env` sets:

```text
BETTER_AUTH_URL=http://localhost:3001
```

That value is the Better Auth base URL, not the Next.js dev-server port. With the current script, the server normally starts on `3000`, while Better Auth is configured to use `3001`. This can cause authentication URL/base URL mismatch. To run on `3001`, use:

```bash
npm run dev -- -p 3001
```

or set `PORT=3001` in the environment, and ensure `BETTER_AUTH_URL` uses the same port.

## 2. Project entry points

There is no single JavaScript `main()` function. Next.js has several entry points depending on the URL.

```text
npm run dev
    |
    v
next dev
    |
    +--> app/layout.js          Root HTML layout
    +--> app/page.js            / page
    +--> app/**/page.*          Other UI pages
    +--> app/**/route.js        API route handlers
    +--> src/infrastructure/auth.js
    +--> src/container.js
```

### Root UI entry

For `/`, Next.js renders:

```text
app/layout.js
    |
    v
app/page.js
```

`app/layout.js` returns the root `<html>` and `<body>`. Its `children` value is the page rendered for the current URL. `app/page.js` renders the home page with links to:

- `/api-docs`
- `/api/openapi`
- `/api/health`

### API route entry

For API URLs, Next.js finds `app/**/route.js` and invokes the exported HTTP method function:

```text
GET /api/health
    -> app/api/health/route.js
    -> exported GET()

POST /api/v1/auth/login
    -> app/api/v1/auth/login/route.js
    -> exported POST(req, context)
```

The exported function is the route entry point. It may call a wrapper, use case, gateway, Better Auth API, or database pool.

## 3. Route map

### UI pages

| URL | File | Purpose |
|---|---|---|
| `/` | `app/page.js` | Home page |
| `/api-docs` | `app/api-docs/page.js` and `app/api-docs/page.jsx` | Swagger UI route; currently two page files |

### API routes

| Method and URL | File | Main behavior |
|---|---|---|
| `GET /api/health` | `app/api/health/route.js` | Queries PostgreSQL through `src/dbconnect.js` |
| `GET /health` | `app/health/route.js` | Duplicate database health route |
| `GET /api/openapi` | `app/api/openapi/route.js` | Returns generated OpenAPI JSON |
| `GET/POST /api/auth/*` | `app/api/auth/[...all]/route.js` | Better Auth catch-all |
| `POST /api/v1/auth/register` | `app/api/v1/auth/register/route.js` | Public registration wrapper |
| `POST /api/v1/auth/login` | `app/api/v1/auth/login/route.js` | Public login wrapper |
| `POST /api/v1/auth/logout` | `app/api/v1/auth/logout/route.js` | Logout wrapper; bearer token checked by use case |
| `POST /api/v1/auth/refresh` | `app/api/v1/auth/refresh/route.js` | Public refresh wrapper |
| `GET/PATCH /api/v1/profile` | `app/api/v1/profile/route.js` | Current user profile |
| `GET /api/v1/roles` | `app/api/v1/roles/route.js` | Available roles; admin/manager policy |
| `GET /api/v1/admin/users` | `app/api/v1/admin/users/route.js` | User list; admin/manager policy |
| `PATCH /api/v1/admin/users/:id` | `app/api/v1/admin/users/[id]/route.js` | Role/ban update; route policy currently `[user, admin]` |

## 4. Startup and module initialization

When `next dev` starts, it does not immediately execute every route module. Next.js compiles and loads modules when the relevant route is requested.

The first request to a route can initialize:

```text
app/api/v1/auth/login/route.js
    |
    +--> import "@/container"
    |      |
    |      +--> import authUseCases
    |      +--> import userUseCases
    |      +--> import authGateway
    |      +--> import userGateway
    |      |
    |      +--> authGateway imports auth.js
    |      +--> userGateway imports auth.js
    |
    +--> import "@/interface/http"
           |
           +--> import auth.js
```

The modules are loaded once per server runtime/module cache.

### `src/infrastructure/auth.js`

This is the central Better Auth configuration module.

It:

1. Creates or reuses a PostgreSQL `Pool`.
2. Reuses `globalThis.pgPool` in development to avoid creating a new pool during module reloads.
3. Configures `betterAuth()` with:
   - PostgreSQL database pool
   - `BETTER_AUTH_SECRET`
   - `BETTER_AUTH_URL`
   - email/password authentication
   - minimum password length of 8
   - additional user fields: `phone` and `address`
   - session expiry/update settings
   - bearer plugin
   - JWT plugin with 15-minute access-token expiry
   - admin plugin with roles `admin`, `manager`, and `user`

The exported `auth` object is used by:

- `src/interface/http.js` for protected-route session checks
- `src/infrastructure/authGateway.js` for custom authentication use cases
- `src/infrastructure/userGateway.js` for profile/admin operations
- `app/api/auth/[...all]/route.js` for Better Auth native endpoints

### `src/container.js`

The container wires application use cases to infrastructure gateways:

```text
authGateway
    -> makeAuthUseCases(authGateway)
    -> authService

userGateway
    -> makeUserUseCases(userGateway)
    -> users
```

The container is a small dependency-injection module. It prevents route files from directly constructing use cases.

## 5. Generic request flow

Most `/api/v1` routes use `src/interface/http.js`:

```text
HTTP request
    |
    v
app/api/v1/.../route.js
    |
    v
route(handler, options)       src/interface/http.js
    |
    +--> Public route?
    |      |
    |      +--> No auth/session check
    |
    +--> Protected route?
           |
           +--> Check Authorization Bearer header
           +--> Check better-auth.session_token cookie
           +--> auth.api.getSession(...)
           +--> If Bearer session lookup failed:
           |      verify JWT with auth.api.verifyJWT/verifyJwt
           +--> If no session:
                  throw 401 Unauthorized
           |
           +--> Role check if route has roles
                  no role or wrong role -> 403 Forbidden
    |
    v
Parse JSON body for POST/PUT/PATCH when needed
    |
    v
handler(ctx)
    |
    +--> use case
    +--> gateway
    +--> Better Auth API
    +--> database
    |
    v
Response.json({ data: result ?? null })
```

The wrapper catches errors:

| Error type | HTTP response |
|---|---|
| Zod validation error | `400` with `{ error: ... }` |
| `AppError` with `statusCode` | The configured status and message |
| Unknown error | `500` with `Internal server error` |

The wrapper's success response shape is:

```json
{
  "data": {}
}
```

For a handler that returns `undefined`, `data` is `null`.

## 6. Authentication flow

### Registration

```text
POST /api/v1/auth/register
    |
    v
app/api/v1/auth/register/route.js
    |
    v
route(..., { isPublic: true })
    |
    v
authService.register(body)
    |
    v
registerSchema.parse(body)        Zod validation
    |
    v
authGateway.register(body)
    |
    v
auth.api.signUpEmail({ body })
    |
    v
Better Auth / PostgreSQL
    |
    v
{ message: "Registered" }
    |
    v
{ data: { message: "Registered" } }
```

The route is public, so `route()` skips session/role checking.

### Login

```text
POST /api/v1/auth/login
    |
    v
route(..., { isPublic: true })
    |
    v
authService.login(body)
    |
    v
loginSchema.parse(body)
    |
    v
authGateway.login(body)
    |
    +--> auth.api.signInEmail({ body })
    |      returns token + user
    |
    +--> create Authorization: Bearer <session token>
    |
    +--> auth.api.getToken({ headers })
           returns access JWT
    |
    v
return:
{
  token: accessToken,
  accessToken,
  refreshToken: session token,
  user
}
    |
    v
{ data: result }
```

The custom login endpoint returns:

- `accessToken`: JWT used for protected API calls
- `refreshToken`: Better Auth session token used to refresh or logout
- `user`: authenticated user

The login endpoint does not directly use the native Better Auth catch-all route.

### Native Better Auth catch-all

```text
/api/auth/*
    |
    v
app/api/auth/[...all]/route.js
    |
    v
toNextJsHandler(auth)
    |
    v
Better Auth native handler
```

This catch-all handles native Better Auth endpoints such as:

- sign-up email
- sign-in email
- sign-out
- session endpoints

The custom `/api/v1/auth/*` endpoints use application use cases and gateways instead.

### Logout

```text
POST /api/v1/auth/logout
Authorization: Bearer <refreshToken>
    |
    v
route(..., { isPublic: true })
    |
    v
authService.logout(headers)
    |
    v
require Authorization header starting with "Bearer "
    |
    v
authGateway.logout(headers)
    |
    v
auth.api.signOut({ headers })
    |
    v
{ data: { message: "Logged out" } }
```

The route is marked public so the generic wrapper does not perform its normal protected-route session check. The use case itself checks the bearer header.

### Refresh

```text
POST /api/v1/auth/refresh
body: { refreshToken }
    |
    v
route(..., { isPublic: true })
    |
    v
authService.refresh(body)
    |
    v
refreshTokenSchema.parse(body)
    |
    v
authGateway.refresh(refreshToken)
    |
    +--> Authorization: Bearer <refreshToken>
    +--> auth.api.getSession({ headers })
    +--> if no current session: null
    +--> auth.api.getToken({ headers })
    |
    v
{
  accessToken,
  refreshToken,
  expiresAt
}
```

If the session is expired or missing, the use case throws `401 Session expired, log in again`.

## 7. Protected API flow

Example:

```text
GET /api/v1/profile
Authorization: Bearer <accessToken>
    |
    v
app/api/v1/profile/route.js
    |
    v
route(({ user }) => user)
    |
    v
src/interface/http.js
    |
    +--> authorization header found
    +--> auth.api.getSession({ headers })
    +--> if session lookup fails:
    |      auth.api.verifyJWT/verifyJwt({ body: { token } })
    |      payload -> synthetic session user
    |
    +--> no session -> 401
    +--> role check if configured
    |
    v
handler({ user: session.user })
    |
    v
return current user
    |
    v
{ data: user }
```

The wrapper supports either:

- Better Auth session cookie
- Bearer session token
- Bearer JWT access token, through JWT verification fallback

The JWT fallback creates a synthetic session object from JWT payload fields such as `sub`, `role`, `name`, and `email`.

## 8. Profile flow

### Get profile

```text
GET /api/v1/profile
    -> route()
    -> auth session/JWT check
    -> handler(({ user }) => user)
    -> current session user
```

### Update profile

```text
PATCH /api/v1/profile
body: { name, phone?, address? }
    |
    v
route(...)
    -> auth session/JWT check
    -> parse JSON
    |
    v
users.updateProfile(ctx, ctx.body)
    |
    v
profileSchema.parse(input)
    |
    v
userGateway.updateProfile(ctx.headers, validatedBody)
    |
    v
auth.api.updateUser({ headers, body })
    |
    v
Better Auth / PostgreSQL
    |
    v
{ data: updatedUser }
```

## 9. Role and administration flow

### List roles

```text
GET /api/v1/roles
    -> route(..., { roles: ["admin", "manager"] })
    -> auth session/JWT check
    -> role check
    -> Object.values(ROLES)
    -> { data: ["user", "manager", "admin"] }
```

### List users

```text
GET /api/v1/admin/users
    -> route(..., { roles: ["admin", "manager"] })
    -> auth session/JWT check
    -> role check
    -> users.listUsers(ctx)
    -> userGateway.listUsers(ctx.headers)
    -> auth.api.listUsers({ headers, query: { limit: 100 } })
    -> Better Auth / PostgreSQL
    -> { data: userList }
```

### Update user role or ban status

```text
PATCH /api/v1/admin/users/:id
body: { role?, banned? }
    |
    v
route(..., { roles: ["user", "admin"] })
    -> auth session/JWT check
    -> role check
    -> parse JSON
    |
    v
users.updateUser(ctx, params.id, body)
    |
    v
updateUserSchema.parse(body)
    |
    +--> if target ID equals current user ID:
    |      throw 400 "You cannot change your own account"
    |
    +--> if role provided:
    |      gateway.setRole(headers, targetId, role)
    |      -> auth.api.setRole(...)
    |
    +--> if banned provided:
           gateway.setBanned(...)
           -> auth.api.banUser(...) or auth.api.unbanUser(...)
    |
    v
{ data: null }
```

Current route policy is:

```text
roles: ["user", "admin"]
```

The Swagger description says this endpoint requires admin. The current route code allows both `user` and `admin`, but the use case rejects changing the current user's own account. Better Auth's admin API may apply further authorization. The route policy should be reviewed if the intended behavior is admin-only.

## 10. Database health flow

```text
GET /api/health
    |
    v
app/api/health/route.js
    |
    v
import { pool } from "@/dbconnect"
    |
    v
pool.query("SELECT NOW() AS current_time, current_database() AS db_name")
    |
    +--> success:
    |      { connected: true, database, serverTime }
    |
    +--> error:
           console.error(...)
           { connected: false, error: error.message }
```

`GET /health` repeats the same logic.

`src/dbconnect.js` creates a PostgreSQL `Pool` using `DATABASE_URL` and stores it in `globalThis.pgPool` during development.

`src/infrastructure/auth.js` also uses `globalThis.pgPool`. Therefore, the auth pool and health route pool can reuse the same global pool in development, depending on module load order.

`lib/databaseconnect.js` is another PostgreSQL pool module, but no current application import points to it. It is currently unused.

## 11. OpenAPI and Swagger flow

### OpenAPI JSON

```text
GET /api/openapi
    |
    v
app/api/openapi/route.js
    |
    v
getDocs() from lib/swagger.js
    |
    v
Response.json(spec)
```

`getDocs()` returns a JavaScript object containing the OpenAPI 3.0 specification.

### Swagger UI

```text
GET /api-docs
    |
    v
app/api-docs/page.js or page.jsx
    |
    v
Swagger UI
    |
    v
fetch /api/openapi
    |
    v
render API documentation
```

Current project caveat: both `app/api-docs/page.js` and `app/api-docs/page.jsx` exist for the same route. Next.js App Router expects one page file for a route. This can cause a conflicting page-file error. The two files currently represent two different implementations:

- `page.js`: client component using `SwaggerUI` directly and URL `/api/openapi`
- `page.jsx`: server component calling `getDocs()` and passing the spec to `react-swagger.jsx`

Only one should remain for `/api-docs`.

## 12. Current configuration caveats

### Next config location

The file:

```text
src/next.config.js
```

contains:

```js
{
  cacheComponents: true,
  partialPrefetching: true
}
```

Next.js normally loads `next.config.js` from the project root. There is no root `next.config.js` in the current project. Therefore, the configuration in `src/next.config.js` is not loaded by `next dev`.

### Dev port versus auth URL

The current script:

```json
"dev": "next dev"
```

starts on the default port unless another port/`PORT` setting is supplied.

The current `.env`:

```text
BETTER_AUTH_URL=http://localhost:3001
```

uses port `3001`. The README also uses `3001`. If `npm run dev` starts on `3000`, auth URLs and callback/base URL behavior can be inconsistent.

Use one of:

```bash
npm run dev -- -p 3001
```

or set `PORT=3001`, while keeping `BETTER_AUTH_URL` on the same port.

### Duplicate health routes

Both:

```text
/api/health
/health
```

execute nearly identical database health checks.

### Duplicate database pool modules

The active health routes import `src/dbconnect.js`.

The auth infrastructure imports `pg` directly and reuses `globalThis.pgPool`.

`lib/databaseconnect.js` is an additional pool module but is not imported by the current application.

## 13. Complete high-level flow

```text
User runs npm run dev
    |
    v
npm -> next dev
    |
    v
Next.js development server
    |
    +--> /                  app/layout.js + app/page.js
    |
    +--> /api-docs          Swagger UI page
    |
    +--> /api/openapi       lib/swagger.js
    |
    +--> /api/health        src/dbconnect.js -> PostgreSQL
    |
    +--> /api/auth/*        Better Auth native handler
    |
    +--> /api/v1/*          route wrapper -> use case -> gateway -> Better Auth
                                |
                                +--> auth session/JWT/role check
                                +--> Zod validation
                                +--> PostgreSQL
```

The most important architectural path for custom API endpoints is:

```text
app/**/route.js
    -> src/interface/http.js
    -> src/container.js
    -> src/application/*UseCases.js
    -> src/infrastructure/*Gateway.js
    -> src/infrastructure/auth.js
    -> Better Auth
    -> PostgreSQL
```

The generic route wrapper handles authentication, authorization, JSON parsing, and error responses. The application use cases handle validation and business rules. The gateways translate use-case calls into Better Auth API calls. Better Auth uses the PostgreSQL pool for users, sessions, roles, and authentication data.
