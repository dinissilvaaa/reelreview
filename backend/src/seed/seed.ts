import { User, type UserDocument } from '../models/User';
import { Movie } from '../models/Movie';
import { Review } from '../models/Review';
import { env } from '../config/env';
import { updateMovieRating } from '../utils/movieStats';
import { buildSeedUsers, SEED_MOVIES, SEED_REVIEWS, type SeedAuthor } from './seedData';

/**
 * Finds each demo user by email or creates it when missing.
 * Returns the documents indexed by their short key ('admin', 'demo', 'critic').
 */
async function getOrCreateUsers(): Promise<Record<SeedAuthor, UserDocument>> {
  const result = {} as Record<SeedAuthor, UserDocument>;
  for (const seedUser of buildSeedUsers(env.adminEmail, env.adminPassword)) {
    const existing = await User.findOne({ email: seedUser.email.toLowerCase() });
    result[seedUser.key] =
      existing ??
      (await User.create({
        username: seedUser.username,
        email: seedUser.email,
        password: seedUser.password,
        role: seedUser.role,
      }));
  }
  return result;
}

/**
 * Seeds demo users, movies and reviews.
 */
export async function seedDatabase({ reset = false }: { reset?: boolean } = {}): Promise<void> {
  if (reset) {
    await Promise.all([Review.deleteMany({}), Movie.deleteMany({}), User.deleteMany({})]);
    console.log('Database cleared');
  } else if ((await Movie.estimatedDocumentCount()) > 0) {
    console.log('Database already has movies - skipping demo data');
    return;
  }

  const users = await getOrCreateUsers();

  const movies = await Movie.insertMany(
    SEED_MOVIES.map((movie) => ({ ...movie, createdBy: users.admin._id })),
  );

  const movieByTitle = new Map(movies.map((movie) => [movie.title, movie]));

  const reviews = SEED_REVIEWS.map((review) => {
    const movie = movieByTitle.get(review.movieTitle);
    if (!movie) throw new Error(`Seed review references unknown movie "${review.movieTitle}"`);
    return { movie: movie._id, user: users[review.author]._id, rating: review.rating, comment: review.comment };
  });
  await Review.insertMany(reviews);

  await Promise.all(movies.map((movie) => updateMovieRating(movie._id)));

  console.log(`Seeded ${Object.keys(users).length} users, ${movies.length} movies and ${reviews.length} reviews`);
}
