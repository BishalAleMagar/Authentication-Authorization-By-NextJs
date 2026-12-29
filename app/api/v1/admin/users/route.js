import { users } from "@/container";
import { ROLES } from "@/domain/roles";
import { route } from "@/interface/http";

export const GET = route((ctx) => users.listUsers(ctx), { roles: [ROLES.ADMIN, ROLES.MANAGER] });
