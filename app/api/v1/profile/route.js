import { users } from "@/container";
import { route } from "@/interface/http";

export const GET = route(({ user }) => user);
export const PATCH = route((ctx) => users.updateProfile(ctx, ctx.body));
