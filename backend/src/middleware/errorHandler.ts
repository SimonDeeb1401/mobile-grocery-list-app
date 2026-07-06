import type { NextApiHandler, NextApiRequest, NextApiResponse } from 'next';
import { ZodError } from 'zod';
import { ApiError } from '../lib/errors';

type RouteHandler = (req: NextApiRequest, res: NextApiResponse) => void | Promise<void>;

function sendError(res: NextApiResponse, err: unknown): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }
  // Mongo duplicate key (e.g. unique email, unique list membership)
  if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    res.status(409).json({ error: 'Resource already exists' });
    return;
  }
  console.error('[api] unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
}

/**
 * Error-handling middleware + method router. Wraps every route so thrown
 * ApiError/ZodError/Mongo errors become consistent JSON error responses.
 */
export function createHandler(methods: Partial<Record<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', RouteHandler>>): NextApiHandler {
  return async (req, res) => {
    try {
      const handler = methods[req.method as keyof typeof methods];
      if (!handler) {
        res.setHeader('Allow', Object.keys(methods));
        throw new ApiError(405, `Method ${req.method} not allowed`);
      }
      await handler(req, res);
    } catch (err) {
      sendError(res, err);
    }
  };
}
