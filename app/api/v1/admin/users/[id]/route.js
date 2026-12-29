import { users } from "@/container";
import { ROLES } from "@/domain/roles";
import { route } from "@/interface/http";

export const PATCH = route((ctx) => users.updateUser(ctx, ctx.params.id, ctx.body), {
  roles: [ROLES.USER, ROLES.ADMIN],
});
