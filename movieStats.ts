import { Types } from 'mongoose';
import { Movie } from '../models/Movie';
import { Review } from '../models/Review';

// Shape of one row returned by the aggregation below
interface RatingStats {
  average: number;
  count: number;
}

/**
 * Recalculates the average rating and review count of one movie.
 * Must be called AFTER the review was created, edited or deleted.
 *
 * Reading the reviews and saving the result are two operations, so another
 * review can change in between. `ratingVersion` detects that:
 *  1. every call first increments the version (atomic $inc);
 *  2. the result is only saved if the version is still the one we started from;
 *  3. otherwise the result may be outdated, so it is thrown away and calculated again.
 *
 * Returns false when the movie does not exist.
 */
export async function updateMovieRating(movieId: Types.ObjectId | string): Promise<boolean> {
  const id = new Types.ObjectId(movieId);

  let movie = await Movie.findByIdAndUpdate(id, { $inc: { ratingVersion: 1 } }, { returnDocument: 'after' }).select('+ratingVersion');

  while (movie) {
    const [stats] = await Review.aggregate<RatingStats>([
      { $match: { movie: id } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    const saved = await Movie.updateOne(
      { _id: id, ratingVersion: movie.ratingVersion },
      {
        averageRating: stats ? Math.round(stats.average * 10) / 10 : 0,
        reviewCount: stats?.count ?? 0,
      },
    );
    if (saved.matchedCount === 1) return true;

    movie = await Movie.findById(id).select('+ratingVersion'); // Another review changed: try again with the new version
  }

  return false;
}
