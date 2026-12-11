import type { MovieFormValues } from '../types';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
export const MAX_COMMENT_LENGTH = 1000;
export const MAX_POSTER_BYTES = 2 * 1024 * 1024;
export const ALLOWED_POSTER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_YEAR = new Date().getFullYear() + 5;

/** true when at least one field has an error message */
export function hasErrors(errors: object): boolean {
  return Object.values(errors).some(Boolean);
}

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(values: LoginValues): FieldErrors<LoginValues> {
  const errors: FieldErrors<LoginValues> = {};
  if (!values.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_REGEX.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  return errors;
}

export interface RegisterValues {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function validateRegister(values: RegisterValues): FieldErrors<RegisterValues> {
  const errors: FieldErrors<RegisterValues> = {};
  if (!USERNAME_REGEX.test(values.username.trim())) {
    errors.username = '3-30 characters: letters, numbers, ".", "_" or "-"';
  }
  if (!EMAIL_REGEX.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!PASSWORD_REGEX.test(values.password)) {
    errors.password = 'At least 8 characters, including a letter and a number';
  }
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export interface ReviewValues {
  rating: number;
  comment: string;
}

export function validateReview(values: ReviewValues): FieldErrors<ReviewValues> {
  const errors: FieldErrors<ReviewValues> = {};
  if (!Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) {
    errors.rating = 'Please choose a rating from 1 to 5 stars';
  }
  if (values.comment.trim().length > MAX_COMMENT_LENGTH) {
    errors.comment = `Comment must have at most ${MAX_COMMENT_LENGTH} characters`;
  }
  return errors;
}

export function validateMovieForm(values: MovieFormValues): FieldErrors<MovieFormValues> {
  const errors: FieldErrors<MovieFormValues> = {};
  const year = Number(values.releaseYear);
  const duration = Number(values.durationMinutes);

  if (!values.title.trim()) errors.title = 'Title is required';
  else if (values.title.trim().length > 150) errors.title = 'At most 150 characters';

  if (values.description.trim().length < 10) errors.description = 'Write at least 10 characters';
  else if (values.description.trim().length > 2000) errors.description = 'At most 2000 characters';

  if (!values.director.trim()) errors.director = 'Director is required';

  if (!values.releaseYear.trim() || !Number.isInteger(year) || year < 1888 || year > MAX_YEAR) {
    errors.releaseYear = `Enter a year between 1888 and ${MAX_YEAR}`;
  }

  if (values.durationMinutes.trim() && (!Number.isInteger(duration) || duration < 1 || duration > 600)) {
    errors.durationMinutes = 'Minutes between 1 and 600 (or leave empty)';
  }

  if (values.genres.length < 1 || values.genres.length > 5) errors.genres = 'Choose between 1 and 5 genres';

  if (values.posterFile) {
    if (!ALLOWED_POSTER_TYPES.includes(values.posterFile.type)) errors.posterFile = 'Use a JPG, PNG, WEBP or GIF image';
    else if (values.posterFile.size > MAX_POSTER_BYTES) errors.posterFile = 'The image must be 2 MB or smaller';
  } else if (values.posterUrl.trim() && !/^(https?:\/\/|\/uploads\/)\S+$/.test(values.posterUrl.trim())) {
    errors.posterUrl = 'The URL must start with http:// or https://';
  }

  return errors;
}
