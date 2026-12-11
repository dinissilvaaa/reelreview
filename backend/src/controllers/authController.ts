import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { HttpError } from '../utils/HttpError';
import { generateToken } from '../utils/token';
import { toPublicUser } from '../utils/serializers';
import { validateLoginInput, validateRegisterInput } from '../utils/validators';
import { getAuthUser } from '../middleware/auth';

// POST /api/auth/register
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const errors = validateRegisterInput(req.body);
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    const body = req.body as { username: string; email: string; password: string };
    const username = body.username.trim();
    const email = body.email.trim().toLowerCase();

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      const message = existing.email === email ? 'This email is already registered' : 'This username is already taken';
      throw new HttpError(409, message);
    }

    const user = await User.create({ username, email, password: body.password });
    const token = generateToken({ id: user._id.toString() });

    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/login
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const errors = validateLoginInput(req.body);
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    const { email, password } = req.body as { email: string; password: string };
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password'); // Explicitly include the hidden hash

    // Same message for "no such email" and "wrong password" so attackers cannot discover which emails exist
    if (!user || !(await user.comparePassword(password))) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const token = generateToken({ id: user._id.toString() });
    res.status(200).json({ token, user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/me (requires a token)
export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authUser = getAuthUser(req);
    const user = await User.findById(authUser.id);
    if (!user) throw new HttpError(404, 'User not found');
    res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
}
