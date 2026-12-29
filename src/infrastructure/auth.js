import { betterAuth } from "better-auth";
import { admin, bearer, jwt } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";
import { Pool } from "pg";

const ac = createAccessControl(defaultStatements);
const roles = {
  admin: ac.newRole(adminAc.statements),
  manager: ac.newRole({ user: ["list"] }),
  user: ac.newRole({ user: [] }),
};

const pool =
  globalThis.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (process.env.NODE_ENV !== "production") globalThis.pgPool = pool;

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
      address: { type: "string", required: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  plugins: [
    bearer(),
    jwt({ jwt: { expirationTime: "15m" } }),
    admin({ ac, roles, defaultRole: "user" }),
  ],
});
