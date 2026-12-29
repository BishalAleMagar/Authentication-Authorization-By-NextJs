import { authService } from "@/container";
import { route } from "@/interface/http";

export const POST = route(
  ({ headers }) => authService.logout(headers),
  { isPublic: true }
);
