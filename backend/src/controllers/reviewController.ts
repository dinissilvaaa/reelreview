import type { NextFunction, Request, Response } from 'express';
import { Movie } from '../models/Movie';
import { Review } from '../models/Review';
import { HttpError } from '../utils/HttpError';
import { validateReviewInput } from '../utils/validators';
import { updateMovieRating } from '../utils/movieStats';
import { getAuthUser } from '../middleware/auth';

// GET /api/movies/:movieId/reviews
export async function getMovieReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const movieId = String(req.params.movieId);
    const movieExists = await Movie.exists({ _id: movieId });
    if (!movieExists) throw new HttpError(404, 'Movie not found');

    const reviews = await Review.find({ movie: movieId })
      .populate('user', 'username')
      .sort({ createdAt: -1 });

    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}

// POST /api/movies/:movieId/reviews (logged-in users)
export async function createReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = getAuthUser(req);
    const movieId = String(req.params.movieId);

    const { errors, value } = validateReviewInput(req.body);
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    const movieExists = await Movie.exists({ _id: movieId });
    if (!movieExists) throw new HttpError(404, 'Movie not found');

    const alreadyReviewed = await Review.exists({ movie: movieId, user: user.id });
    if (alreadyReviewed) throw new HttpError(409, 'You have already reviewed this movie. Edit your review instead.');

    const review = await Review.create({
      movie: movieId,
      user: user.id,
      rating: value.rating,
      comment: value.comment ?? '',
    });

    await updateMovieRating(movieId);
    await review.populate('user', 'username');

    res.status(201).json({ review });
  } catch (error) {
    next(error);
  }
}

// GET /api/reviews/me (logged-in users)
export async function getMyReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = getAuthUser(req);
    const reviews = await Review.find({ user: user.id })
      .populate('movie', 'title posterUrl releaseYear genres')
      .sort({ updatedAt: -1 });

    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}

// PUT /api/reviews/:id (author only)
export async function updateReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = getAuthUser(req);
    const review = await Review.findById(req.params.id);
    if (!review) throw new HttpError(404, 'Review not found');
    if (review.user.toString() !== user.id) throw new HttpError(403, 'You can only edit your own reviews');

    const { errors, value } = validateReviewInput(req.body, { partial: true });
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    if (value.rating !== undefined) review.rating = value.rating;
    if (value.comment !== undefined) review.comment = value.comment;
    await review.save();

    await updateMovieRating(review.movie);
    await review.populate('user', 'username');

    res.status(200).json({ review });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/reviews/:id (author or admin)
export async function deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = getAuthUser(req);
    const review = await Review.findById(req.params.id);
    if (!review) throw new HttpError(404, 'Review not found');

    const isAuthor = review.user.toString() === user.id;
    const isAdmin = user.role === 'admin';
    if (!isAuthor && !isAdmin) throw new HttpError(403, 'You can only delete your own reviews');

    await review.deleteOne();
    await updateMovieRating(review.movie);

    res.status(200).json({ message: 'Review deleted successfully', id: review._id });
  } catch (error) {
    next(error);
  }
}
