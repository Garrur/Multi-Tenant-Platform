import { z } from 'zod';

export const inviteUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  roleId: z.string().uuid(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
});

export const changeRoleSchema = z.object({
  roleId: z.string().uuid(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email(),
});
