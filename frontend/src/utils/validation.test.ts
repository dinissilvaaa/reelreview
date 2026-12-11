import { describe, expect, it } from 'vitest';
import { hasErrors, validateLogin, validateMovieForm, validateRegister, validateReview } from './validation';
import type { MovieFormValues } from '../types';

// A valid movie form, modified per test
const validMovie: MovieFormValues = {
  title: 'Arrival',
  description: 'A linguist tries to talk to aliens.',
  director: 'Denis Villeneuve',
  releaseYear: '2016',
  durationMinutes: '116',
  genres: ['Sci-Fi'],
  posterUrl: '',
  posterFile: null,
};

describe('validateLogin', () => {
  it('requires a valid email and a password', () => {
    expect(validateLogin({ email: 'nope', password: '' })).toEqual({ email: 'Enter a valid email address', password: 'Password is required' });
    expect(hasErrors(validateLogin({ email: 'a@b.co', password: 'x' }))).toBe(false);
  });
});

describe('validateRegister', () => {
  it('detects a weak password and a mismatching confirmation', () => {
    const errors = validateRegister({ username: 'john', email: 'john@mail.com', password: 'abc', confirmPassword: 'abcd' });
    expect(errors.password).toBeDefined();
    expect(errors.confirmPassword).toBe('Passwords do not match');
    expect(errors.username).toBeUndefined();
  });
});

describe('validateReview', () => {
  it('requires a star rating', () => {
    expect(validateReview({ rating: 0, comment: '' }).rating).toBeDefined();
    expect(hasErrors(validateReview({ rating: 4, comment: 'Nice' }))).toBe(false);
  });
});

describe('validateMovieForm', () => {
  it('accepts a valid movie', () => {
    expect(hasErrors(validateMovieForm(validMovie))).toBe(false);
  });

  it('rejects missing genres, bad year and a non-image file', () => {
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const errors = validateMovieForm({ ...validMovie, genres: [], releaseYear: '1500', posterFile: file });
    expect(errors.genres).toBeDefined();
    expect(errors.releaseYear).toBeDefined();
    expect(errors.posterFile).toBe('Use a JPG, PNG, WEBP or GIF image');
  });

  it('allows an empty duration but rejects a negative one', () => {
    expect(validateMovieForm({ ...validMovie, durationMinutes: '' }).durationMinutes).toBeUndefined();
    expect(validateMovieForm({ ...validMovie, durationMinutes: '-5' }).durationMinutes).toBeDefined();
  });
});
