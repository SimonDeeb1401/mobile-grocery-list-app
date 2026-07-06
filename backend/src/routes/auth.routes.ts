import { z } from 'zod';
import * as authController from '../controllers/auth.controller';
import { createHandler } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

/** POST /api/auth/register */
export const registerRoute = createHandler({
  POST: async (req, res) => {
    const body = validateBody(req, registerSchema);
    const result = await authController.register(body);
    res.status(201).json(result);
  },
});

/** POST /api/auth/login */
export const loginRoute = createHandler({
  POST: async (req, res) => {
    const body = validateBody(req, loginSchema);
    const result = await authController.login(body);
    res.status(200).json(result);
  },
});

/** POST /api/auth/refresh */
export const refreshRoute = createHandler({
  POST: async (req, res) => {
    const body = validateBody(req, refreshSchema);
    const result = await authController.refresh(body.refreshToken);
    res.status(200).json(result);
  },
});
