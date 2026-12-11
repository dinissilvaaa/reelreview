import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { verifyToken } from '../utils/token';
import { HttpError } from '../utils/HttpError';

/**
 * Reads "Authorization: Bearer <token>", verifies it and loads the user.
 * Responds 401 Unauthorized when the token is missing, invalid or expired.
 */
export async function protect(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Not authorized: please log in' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();

  try {
    const { id } = verifyToken(token);
    const user = await User.findById(id);
    if (!user) {
      res.status(401).json({ message: 'Not authorized: this account no longer exists' });
      return;
    }
    req.user = { id: user._id.toString(), username: user.username, role: user.role };
    next();
  } catch {
    res.status(401).json({ message: 'Not authorized: invalid or expired token' });
  }
}

/**
 * Allows the request only for admins. Must run after `protect`.
 * Responds 403 Forbidden for logged-in users that are not admins.
 */
export function adminOnly(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Forbidden: admin access required' });
    return;
  }
  next();
}

/**
 * Returns req.user or throws 401. Controllers behind `protect` use this
 * instead of `req.user!` so TypeScript knows the user exists.
 */
export function getAuthUser(req: Request): Express.AuthUser {
  if (!req.user) throw new HttpError(401, 'Not authorized: please log in'); // Should never happen behind `protect`
  return req.user;
}
