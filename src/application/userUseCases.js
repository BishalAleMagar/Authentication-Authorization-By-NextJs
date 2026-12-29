import { AppError } from "../domain/errors.js";
import { profileSchema, updateUserSchema } from "./schemas.js";

// gateway is injected, so this file does not depend on Better Auth
export function makeUserUseCases(gateway) {
  return {
    updateProfile: (ctx, input) => gateway.updateProfile(ctx.headers, profileSchema.parse(input)),

    listUsers: (ctx) => gateway.listUsers(ctx.headers),

    async updateUser(ctx, targetId, input) {
      const { role, banned } = updateUserSchema.parse(input);
      if (ctx.user.id === targetId) throw new AppError(400, "You cannot change your own account");
      if (role !== undefined) await gateway.setRole(ctx.headers, targetId, role);
      if (banned !== undefined) await gateway.setBanned(ctx.headers, targetId, banned);
    },
  };
}
