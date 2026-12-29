import { auth } from "./auth.js";

export const userGateway = {
  updateProfile: (headers, body) => auth.api.updateUser({ headers, body }),
  listUsers: (headers) => auth.api.listUsers({ headers, query: { limit: 100 } }),
  setRole: (headers, userId, role) => auth.api.setRole({ headers, body: { userId, role } }),
  setBanned: (headers, userId, banned) =>
    banned
      ? auth.api.banUser({ headers, body: { userId } })
      : auth.api.unbanUser({ headers, body: { userId } }),
};
