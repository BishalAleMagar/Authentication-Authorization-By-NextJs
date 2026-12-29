import { AppError } from "../domain/errors.js";
import { registerSchema, loginSchema, refreshTokenSchema } from "./schemas.js";

export function makeAuthUseCases(gateway) {
  return {
    async register(input) {
      await gateway.register(registerSchema.parse(input));
      return { message: "Registered" };
    },

    login: (input) => gateway.login(loginSchema.parse(input)),

    async logout(headers) {
      const authorization = headers.get("authorization");
      if (!authorization?.startsWith("Bearer ")) {
        throw new AppError(401, "Unauthorized");
      }

      await gateway.logout(headers);
      return { message: "Logged out" };
    },

    async refresh(input) {
      const { refreshToken } = refreshTokenSchema.parse(input);
      const result = await gateway.refresh(refreshToken);
      if (!result) throw new AppError(401, "Session expired, log in again");
      return result;
    },
  };
}
