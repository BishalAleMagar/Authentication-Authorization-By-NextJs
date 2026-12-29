import { makeAuthUseCases } from "./application/authUseCases.js";
import { makeUserUseCases } from "./application/userUseCases.js";
import { authGateway } from "./infrastructure/authGateway.js";
import { userGateway } from "./infrastructure/userGateway.js";

export const authService = makeAuthUseCases(authGateway);
export const users = makeUserUseCases(userGateway);
