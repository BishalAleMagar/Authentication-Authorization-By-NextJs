<<<<<<< HEAD
# Setup
1. `npm install`
2. `createdb betterauth` (use a new database)
3. Copy `.env.example` to `.env` and fill it in
4. `npm run migrate`
5. `npm run dev`

# Try it
    curl -X POST localhost:3001/api/auth/sign-up/email -H 'Content-Type: application/json' \
      -d '{"name":"Asha","email":"asha@example.com","password":"secret123"}'

    curl -i -X POST localhost:3001/api/auth/sign-in/email -H 'Content-Type: application/json' \
      -d '{"email":"asha@example.com","password":"secret123"}'

Copy the `set-auth-token` response header, then:

    curl localhost:3001/api/v1/profile -H 'Authorization: Bearer TOKEN'

    curl -X POST localhost:3001/api/auth/sign-out -H 'Authorization: Bearer TOKEN' \
      -H 'Origin: http://localhost:3001' -H 'Content-Type: application/json' -d '{}'

# First admin
    UPDATE "user" SET role = 'admin' WHERE email = 'asha@example.com';

After changing the role, log out and log in again so the session contains the new role.

# Your endpoints
- GET, PATCH /api/v1/profile: logged in. PATCH body: name, phone, address
- GET /api/v1/admin/users: admin, manager (first 100)
- PATCH /api/v1/admin/users/:id: admin. Body: role and/or banned

# /api/v1 routes
- POST auth/register: name, email, password
- POST auth/login: email, password. Returns data.accessToken and data.refreshToken
- POST auth/logout: send the refreshToken as `Authorization: Bearer <refreshToken>`; no body or user ID is required
- POST auth/refresh: body `{"refreshToken":"..."}`. Returns a new accessToken and the current refreshToken
- GET roles: admin, manager

# API documentation
- Swagger UI: `http://localhost:3001/api-docs`
- OpenAPI JSON: `http://localhost:3001/api/openapi`

In Swagger UI, click **Authorize**, enter the bearer token returned by login as `TOKEN`
(without the `Bearer ` prefix), and execute protected endpoints.

# Implementation documentation

See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for the architecture, libraries, authentication flows,
authorization rules, database setup, endpoint reference, and error-response format.
=======
# Authentication-Authorization-NextJs
>>>>>>> b8729259e2d4458848091c4fbf0b72e6f1a7abc2
