import type { NextApiRequest, NextApiResponse } from 'next';
import { ApiError } from '../lib/errors';
import { verifyAccessToken } from '../lib/jwt';
import type { AuthenticatedRequest } from '../types';

type AuthedHandler = (req: AuthenticatedRequest, res: NextApiResponse) => void | Promise<void>;

/**
 * Auth middleware: verifies the Bearer access token from the Authorization
 * header and attaches the user id to the request before calling the handler.
 * Throws 401 (handled by createHandler) when the token is missing or invalid.
 */
export function authenticate(handler: AuthedHandler) {
  return async (req: NextApiRequest, res: NextApiResponse): Promise<void> => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Missing Authorization header');
    }
    const payload = verifyAccessToken(header.slice('Bearer '.length).trim());
    const authedReq = req as AuthenticatedRequest;
    authedReq.userId = payload.sub;
    await handler(authedReq, res);
  };
}
