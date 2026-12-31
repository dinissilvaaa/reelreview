import type { NextFunction, Request, Response } from 'express';
import { Movie } from '../models/Movie';
import { Review } from '../models/Review';
import { GENRES, isGenre, type Genre } from '../constants/genres';
import { HttpError } from '../utils/HttpError';
import { escapeRegex, parsePositiveInt, queryString } from '../utils/query';
import { normalizeMovieInput, validateMovieInput } from '../utils/validators';
import { deleteLocalPoster, removeUploadedFile } from '../utils/files';
import { getAuthUser } from '../middleware/auth';

const SORT_OPTIONS = {
  newest: { createdAt: -1, _id: -1 },
  rating: { averageRating: -1, reviewCount: -1, _id: -1 },
  popular: { reviewCount: -1, averageRating: -1, _id: -1 },
  year: { releaseYear: -1, _id: -1 },
  title: { title: 1, _id: 1 },
} as const; // `_id` is a tie-breaker so pagination order is always stable

type SortKey = keyof typeof SORT_OPTIONS;

// GET /api/movies?search=&genre=&sort=&page=&limit=
export async function getMovies(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const search = queryString(req.query.search)?.trim() ?? '';
    const genre = queryString(req.query.genre)?.trim() ?? '';
    const sort = queryString(req.query.sort) ?? 'newest';
    const page = parsePositiveInt(req.query.page, 1, 10_000);
    const limit = parsePositiveInt(req.query.limit, 12, 50);

    if (search.length > 100) throw new HttpError(400, 'Search text must have at most 100 characters');
    if (genre && !isGenre(genre)) throw new HttpError(400, `Unknown genre "${genre}"`);
    if (!Object.hasOwn(SORT_OPTIONS, sort)) {
      throw new HttpError(400, `Sort must be one of: ${Object.keys(SORT_OPTIONS).join(', ')}`);
    }

    const filter: Record<string, unknown> = {};
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: pattern }, { director: pattern }];
    }
    if (genre) filter.genres = genre;

    const [movies, total] = await Promise.all([
      Movie.find(filter)
        .sort(SORT_OPTIONS[sort as SortKey])
        .skip((page - 1) * limit)
        .limit(limit),
      Movie.countDocuments(filter),
    ]);

    res.status(200).json({
      movies,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/movies/genres
export function getGenres(_req: Request, res: Response): void {
  res.status(200).json({ genres: GENRES });
}

// GET /api/movies/:id
export async function getMovieById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) throw new HttpError(404, 'Movie not found');
    res.status(200).json({ movie });
  } catch (error) {
    next(error);
  }
}

// POST /api/movies (admin only, JSON or multipart/form-data with an optional "poster" file)
export async function createMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const admin = getAuthUser(req);
    const input = normalizeMovieInput(req.body);
    const errors = validateMovieInput(input);
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    const movie = await Movie.create({
      title: input.title,
      description: input.description,
      director: input.director,
      releaseYear: input.releaseYear,
      durationMinutes: input.durationMinutes ?? undefined,
      genres: input.genres as Genre[],
      posterUrl: req.file ? `/uploads/${req.file.filename}` : (input.posterUrl ?? ''), // Uploaded file wins over a URL
      createdBy: admin.id,
    });

    res.status(201).json({ movie });
  } catch (error) {
    await removeUploadedFile(req.file); // Do not keep an image for a movie that was not created
    next(error);
  }
}

// PUT /api/movies/:id (admin only, JSON or multipart/form-data)
export async function updateMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) throw new HttpError(404, 'Movie not found');

    const input = normalizeMovieInput(req.body);
    if (input.posterUrl !== undefined && input.posterUrl === movie.posterUrl) delete input.posterUrl;
    const errors = validateMovieInput(input, { partial: true });
    if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);

    const previousPoster = movie.posterUrl;

    if (input.title !== undefined) movie.title = input.title;
    if (input.description !== undefined) movie.description = input.description;
    if (input.director !== undefined) movie.director = input.director;
    if (input.releaseYear !== undefined) movie.releaseYear = input.releaseYear;
    if (input.durationMinutes !== undefined) movie.durationMinutes = input.durationMinutes ?? undefined;
    if (input.genres !== undefined) movie.genres = input.genres as Genre[];
    if (req.file) movie.posterUrl = `/uploads/${req.file.filename}`;
    else if (input.posterUrl !== undefined) movie.posterUrl = input.posterUrl;

    await movie.save();

    if (movie.posterUrl !== previousPoster) await deleteLocalPoster(previousPoster);
    res.status(200).json({ movie });
  } catch (error) {
    await removeUploadedFile(req.file); // Failed update -> discard the new image
    next(error);
  }
}

// DELETE /api/movies/:id (admin only)
export async function deleteMovie(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) throw new HttpError(404, 'Movie not found');

    await Review.deleteMany({ movie: movie._id });
    await movie.deleteOne();
    await Review.deleteMany({ movie: movie._id }); // Reviews written while the movie was being deleted
    await deleteLocalPoster(movie.posterUrl);

    res.status(200).json({ message: 'Movie deleted successfully', id: movie._id });
  } catch (error) {
    next(error);
  }
}
