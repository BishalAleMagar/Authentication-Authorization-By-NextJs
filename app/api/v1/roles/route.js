import { ROLES } from "@/domain/roles";
import { route } from "@/interface/http";

export const GET = route(() => Object.values(ROLES), { roles: [ROLES.ADMIN, ROLES.MANAGER] });
