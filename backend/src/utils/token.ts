import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

// Data stored inside the token (kept minimal: never put passwords here)
export interface TokenPayload {
  id: string;
}

/**
 * Signs a new token for the given user id.
 */
export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

/**
 * Verifies a token and returns its payload.
 * Throws if the token is invalid, was tampered with, or has expired.
 */
export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (typeof decoded === 'string' || typeof decoded.id !== 'string') {
    throw new Error('Invalid token payload');
  }
  return { id: decoded.id };
}
