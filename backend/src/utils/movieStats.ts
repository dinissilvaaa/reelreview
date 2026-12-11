import { Types } from 'mongoose';
import { Movie } from '../models/Movie';
import { Review } from '../models/Review';

// Shape of one row returned by the aggregation below
interface RatingStats {
  average: number;
  count: number;
}

/**
 * Uses a MongoDB aggregation pipeline to compute the average rating
 * and review count of one movie, then stores them on the movie.
 */
export async function updateMovieRating(movieId: Types.ObjectId | string): Promise<void> {
  const id = new Types.ObjectId(String(movieId));

  const [stats] = await Review.aggregate<RatingStats>([
    { $match: { movie: id } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await Movie.findByIdAndUpdate(id, {
    averageRating: stats ? Math.round(stats.average * 10) / 10 : 0,
    reviewCount: stats?.count ?? 0,
  });
}
