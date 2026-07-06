import type { NextApiRequest } from 'next';
import type { ZodType } from 'zod';
import { ApiError } from '../lib/errors';

/**
 * Request validation middleware: parses and returns the request body against
 * a zod schema. Throws ZodError (→ 400 via createHandler) on invalid input.
 */
export function validateBody<T>(req: NextApiRequest, schema: ZodType<T>): T {
  if (req.body === undefined || req.body === null || typeof req.body !== 'object') {
    throw ApiError.badRequest('Request body must be JSON');
  }
  return schema.parse(req.body);
}
