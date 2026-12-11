import { isGenre } from '../constants/genres';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/; // 8-72 chars with at least 1 letter and 1 digit (bcrypt max is 72)
const POSTER_URL_REGEX = /^https?:\/\/\S+$/; // Clients may only send http(s) URLs; "/uploads/..." paths are set by the server
const MAX_YEAR = new Date().getFullYear() + 5;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Validates the body of POST /api/auth/register */
export function validateRegisterInput(body: unknown): string[] {
  if (!isPlainObject(body)) return ['Request body must be a JSON object'];
  const errors: string[] = [];
  const { username, email, password } = body;

  if (typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
    errors.push('Username must be 3-30 characters and use only letters, numbers, ".", "_" or "-"');
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required');
  }
  if (typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
    errors.push('Password must be 8-72 characters long and contain at least one letter and one number');
  }
  return errors;
}

/** Validates the body of POST /api/auth/login */
export function validateLoginInput(body: unknown): string[] {
  if (!isPlainObject(body)) return ['Request body must be a JSON object'];
  const errors: string[] = [];
  if (!isNonEmptyString(body.email)) errors.push('Email is required');
  if (!isNonEmptyString(body.password)) errors.push('Password is required');
  return errors;
}

export interface MovieInput {
  title?: string;
  description?: string;
  director?: string;
  releaseYear?: number;
  durationMinutes?: number | null;
  genres?: string[];
  posterUrl?: string;
}

// Converts "Action, Drama" | ["Action","Drama"] | '["Action","Drama"]' into a string array
function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim());
  if (typeof value !== 'string') return [];
  const text = value.trim();
  if (text.startsWith('[')) {
    try {
      return toStringArray(JSON.parse(text));
    } catch {
      return [];
    }
  }
  return text.split(',').map((item) => item.trim()).filter(Boolean);
}

function toTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Turns a raw request body (JSON or multipart/form-data, where every value
 * is a string) into a typed MovieInput. Only fields present in the body are copied.
 */
export function normalizeMovieInput(body: unknown): MovieInput {
  if (!isPlainObject(body)) return {};
  const input: MovieInput = {};

  if ('title' in body) input.title = toTrimmedString(body.title);
  if ('description' in body) input.description = toTrimmedString(body.description);
  if ('director' in body) input.director = toTrimmedString(body.director);
  if ('releaseYear' in body) input.releaseYear = body.releaseYear === '' ? Number.NaN : Number(body.releaseYear);
  if ('durationMinutes' in body) {
    const raw = body.durationMinutes;
    input.durationMinutes = raw === '' || raw === null ? null : Number(raw);
  }
  if ('genres' in body) input.genres = toStringArray(body.genres);
  if ('posterUrl' in body) input.posterUrl = toTrimmedString(body.posterUrl);

  return input;
}

/**
 * Validates a normalised movie.
 * partial = false -> creating a movie, required fields must exist.
 * partial = true  -> updating a movie, only the fields sent are checked.
 */
export function validateMovieInput(input: MovieInput, { partial = false } = {}): string[] {
  const errors: string[] = [];

  if (input.title !== undefined || !partial) {
    if (!input.title) errors.push('Title is required');
    else if (input.title.length > 150) errors.push('Title must have at most 150 characters');
  }

  if (input.description !== undefined || !partial) {
    if (!input.description) errors.push('Description is required');
    else if (input.description.length < 10) errors.push('Description must have at least 10 characters');
    else if (input.description.length > 2000) errors.push('Description must have at most 2000 characters');
  }

  if (input.director !== undefined || !partial) {
    if (!input.director) errors.push('Director is required');
    else if (input.director.length > 100) errors.push('Director must have at most 100 characters');
  }

  if (input.releaseYear !== undefined || !partial) {
    const year = input.releaseYear;
    if (year === undefined || !Number.isInteger(year) || year < 1888 || year > MAX_YEAR) {
      errors.push(`Release year must be a whole number between 1888 and ${MAX_YEAR}`);
    }
  }

  if (input.durationMinutes !== undefined && input.durationMinutes !== null) {
    const minutes = input.durationMinutes;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
      errors.push('Duration must be a whole number of minutes between 1 and 600');
    }
  }

  if (input.genres !== undefined || !partial) {
    const genres = input.genres ?? [];
    if (genres.length < 1 || genres.length > 5) errors.push('Choose between 1 and 5 genres');
    const invalid = genres.filter((genre) => !isGenre(genre));
    if (invalid.length > 0) errors.push(`Invalid genre(s): ${invalid.join(', ')}`);
  }

  if (input.posterUrl) {
    if (!POSTER_URL_REGEX.test(input.posterUrl)) errors.push('Poster URL must start with http:// or https://');
  }

  return errors;
}

export interface ReviewInput {
  rating?: number;
  comment?: string;
}

/**
 * Validates and normalises a review body.
 * Returns both the errors and the cleaned value.
 */
export function validateReviewInput(body: unknown, { partial = false } = {}): { errors: string[]; value: ReviewInput } {
  if (!isPlainObject(body)) return { errors: ['Request body must be a JSON object'], value: {} };
  const errors: string[] = [];
  const value: ReviewInput = {};

  if (body.rating !== undefined || !partial) {
    const rating = typeof body.rating === 'string' ? Number(body.rating) : body.rating;
    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      errors.push('Rating must be a whole number between 1 and 5');
    } else {
      value.rating = rating;
    }
  }

  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== 'string') errors.push('Comment must be text');
    else if (body.comment.trim().length > 1000) errors.push('Comment must have at most 1000 characters');
    else value.comment = body.comment.trim();
  }

  return { errors, value };
}
