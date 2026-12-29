import { z } from "zod";
import { auth } from "@/infrastructure/auth";
import { AppError } from "@/domain/errors";

// Authentication, role check, body parsing and error handling for every route
export function route(handler, { roles, isPublic = false } = {}) {
  return async (req, context) => {
    try {
      let session = null;
      if (!isPublic) {
        const hasBearer = req.headers.get("authorization")?.startsWith("Bearer ");
        const hasSessionCookie = req.headers.get("cookie")?.includes("better-auth.session_token");
        if (!hasBearer && !hasSessionCookie) throw new AppError(401, "Unauthorized");

        session = await auth.api.getSession({ headers: req.headers });
        if (!session && hasBearer) {
          const token = req.headers.get("authorization").slice("Bearer ".length).trim();
          const verifier = auth.api.verifyJWT ?? auth.api.verifyJwt;
          if (verifier) {
            const verified = await verifier({ body: { token } });
            const payload = verified?.payload;
            if (payload) {
              session = {
                user: {
                  id: payload.sub,
                  role: payload.role,
                  name: payload.name,
                  email: payload.email,
                },
              };
            }
          }
        }
        if (!session) throw new AppError(401, "Unauthorized");
        const role = session.user?.role;
        if (roles && (!role || !roles.includes(role))) throw new AppError(403, "Forbidden");
      }

      let body;
      if (
        ["POST", "PUT", "PATCH"].includes(req.method) &&
        (req.method === "PATCH" || req.headers.get("content-type")?.includes("application/json"))
      ) {
        body = await req.json().catch(() => {
          throw new AppError(400, "Invalid JSON body");
        });
      }
      const data = await handler({
        body,
        headers: req.headers,
        user: session?.user,
        params: await context?.params,
      });
      return Response.json({ data: data ?? null });
    } catch (err) {
      if (err instanceof z.ZodError)
        return Response.json({ error: z.prettifyError(err) }, { status: 400 });
      if (err.statusCode)
        return Response.json({ error: err.body?.message ?? err.message }, { status: err.statusCode });
      console.error(err);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
