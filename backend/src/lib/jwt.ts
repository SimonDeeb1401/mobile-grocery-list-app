import jwt, { type SignOptions } from 'jsonwebtoken';
import { ApiError } from './errors';
import type { TokenPayload } from '../types';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See backend/.env.example.`);
  }
  return value;
}

export function signAccessToken(userId: string): string {
  const payload: TokenPayload = { sub: userId, type: 'access' };
  return jwt.sign(payload, requireEnv('JWT_ACCESS_SECRET'), {
    expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN ?? '15m') as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(userId: string): string {
  const payload: TokenPayload = { sub: userId, type: 'refresh' };
  return jwt.sign(payload, requireEnv('JWT_REFRESH_SECRET'), {
    expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '7d') as SignOptions['expiresIn'],
  });
}

function verifyToken(token: string, secret: string, expectedType: TokenPayload['type']): TokenPayload {
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, secret) as TokenPayload;
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
  if (payload.type !== expectedType || typeof payload.sub !== 'string') {
    throw ApiError.unauthorized('Invalid token type');
  }
  return payload;
}

export function verifyAccessToken(token: string): TokenPayload {
  return verifyToken(token, requireEnv('JWT_ACCESS_SECRET'), 'access');
}

export function verifyRefreshToken(token: string): TokenPayload {
  return verifyToken(token, requireEnv('JWT_REFRESH_SECRET'), 'refresh');
}
