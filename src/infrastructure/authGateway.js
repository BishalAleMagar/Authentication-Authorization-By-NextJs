import { auth } from "./auth.js";

export const authGateway = {
  register: (body) => auth.api.signUpEmail({ body }),
  async login(body) {
    const { token, user } = await auth.api.signInEmail({ body });
    const headers = new Headers({ authorization: `Bearer ${token}` });
    const { token: accessToken } = await auth.api.getToken({ headers });
    return { token: accessToken, accessToken, refreshToken: token, user };
  },
  logout: (headers) => auth.api.signOut({ headers }),
  getSession: (headers) => auth.api.getSession({ headers }),
  async refresh(refreshToken) {
    const headers = new Headers({ authorization: `Bearer ${refreshToken}` });
    const current = await auth.api.getSession({ headers });
    if (!current) return null;
    const { token: accessToken } = await auth.api.getToken({ headers });
    return {
      accessToken,
      refreshToken,
      expiresAt: current.session.expiresAt,
    };
  },
};
