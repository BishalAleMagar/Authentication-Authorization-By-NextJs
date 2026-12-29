import { z } from "zod";
import { ROLES } from "../domain/roles.js";

export const profileSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
});

export const updateUserSchema = z
  .strictObject({
    role: z.enum(Object.values(ROLES)).optional(),
    banned: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.banned !== undefined, "Send role or banned");

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.strictObject({ email: z.email(), password: z.string().min(1).max(128) });

export const refreshTokenSchema = z.strictObject({
  refreshToken: z.string().trim().min(1),
});
