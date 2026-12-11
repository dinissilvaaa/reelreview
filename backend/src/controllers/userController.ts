import type { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { User } from '../models/User';
import { Review } from '../models/Review';
import { isUserRole } from '../constants/roles';
import { HttpError } from '../utils/HttpError';
import { toPublicUser } from '../utils/serializers';
import { updateMovieRating } from '../utils/movieStats';
import { getAuthUser } from '../middleware/auth';

// GET /api/users (admin)
export async function getUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [users, reviewCounts] = await Promise.all([
      User.find().sort({ createdAt: -1 }),
      Review.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
    ]);

    const countByUser = new Map(reviewCounts.map((row) => [row._id.toString(), row.count]));

    res.status(200).json({
      users: users.map((user) => ({
        ...toPublicUser(user),
        reviewCount: countByUser.get(user._id.toString()) ?? 0,
      })),
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id/role (admin)
export async function updateUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const admin = getAuthUser(req);
    const role: unknown = req.body?.role;

    if (!isUserRole(role)) throw new HttpError(400, 'Role must be "user" or "admin"');
    if (req.params.id === admin.id) throw new HttpError(400, 'You cannot change your own role'); // Avoid locking yourself out

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { returnDocument: 'after', runValidators: true },
    );
    if (!user) throw new HttpError(404, 'User not found');

    res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/users/:id (admin)
export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const admin = getAuthUser(req);
    if (req.params.id === admin.id) throw new HttpError(400, 'You cannot delete your own account');

    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found');

    const movieIds: Types.ObjectId[] = await Review.distinct('movie', { user: user._id });
    await Review.deleteMany({ user: user._id });
    await Promise.all(movieIds.map((movieId) => updateMovieRating(movieId)));
    await user.deleteOne();

    res.status(200).json({ message: 'User deleted successfully', id: user._id });
  } catch (error) {
    next(error);
  }
}
