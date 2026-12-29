import { authService } from "@/container";
import { route } from "@/interface/http";

export const POST = route(({ body }) => authService.refresh(body), { isPublic: true });
