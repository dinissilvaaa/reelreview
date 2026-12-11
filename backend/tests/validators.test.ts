import { describe, expect, it } from 'vitest';
import {
  normalizeMovieInput,
  validateLoginInput,
  validateMovieInput,
  validateRegisterInput,
  validateReviewInput,
} from '../src/utils/validators';
import { escapeRegex, parsePositiveInt } from '../src/utils/query';

describe('validateRegisterInput', () => {
  it('accepts a valid registration', () => {
    const errors = validateRegisterInput({ username: 'john_doe', email: 'john@example.com', password: 'secret123' });
    expect(errors).toEqual([]);
  });

  it('rejects a bad email, short username and weak password', () => {
    const errors = validateRegisterInput({ username: 'jo', email: 'not-an-email', password: 'short' });
    expect(errors).toHaveLength(3);
  });

  it('rejects non-string values (NoSQL injection attempt)', () => {
    const errors = validateRegisterInput({ username: 'john', email: { $gt: '' }, password: 'secret123' }); // Object instead of string
    expect(errors).toContain('A valid email address is required');
  });
});

describe('validateLoginInput', () => {
  it('requires email and password', () => {
    expect(validateLoginInput({})).toEqual(['Email is required', 'Password is required']);
  });
});

describe('normalizeMovieInput + validateMovieInput', () => {
  it('converts multipart form strings into proper types', () => {
    const input = normalizeMovieInput({ title: ' Up ', releaseYear: '2009', durationMinutes: '96', genres: 'Animation, Family' });
    expect(input).toEqual({ title: 'Up', releaseYear: 2009, durationMinutes: 96, genres: ['Animation', 'Family'] });
  });

  it('accepts genres sent as a JSON array string', () => {
    expect(normalizeMovieInput({ genres: '["Drama","War"]' }).genres).toEqual(['Drama', 'War']);
  });

  it('reports every missing required field when creating', () => {
    const errors = validateMovieInput({});
    expect(errors).toEqual(
      expect.arrayContaining(['Title is required', 'Description is required', 'Director is required', 'Choose between 1 and 5 genres']),
    );
  });

  it('only checks the fields that are sent when updating (partial)', () => {
    expect(validateMovieInput({ title: 'New title' }, { partial: true })).toEqual([]);
  });

  it('rejects unknown genres and impossible years', () => {
    const errors = validateMovieInput(
      normalizeMovieInput({ title: 'X', description: 'Long enough text', director: 'Y', releaseYear: 1700, genres: ['Drama', 'Cooking'] }),
    );
    expect(errors.some((error) => error.startsWith('Release year'))).toBe(true);
    expect(errors).toContain('Invalid genre(s): Cooking');
  });

  it('only accepts http(s) poster URLs', () => {
    const base = { title: 'X', description: 'Long enough text', director: 'Y', releaseYear: 2000, genres: ['Drama'] };
    expect(validateMovieInput({ ...base, posterUrl: 'javascript:alert(1)' })).toContain('Poster URL must start with http:// or https://');
    expect(validateMovieInput({ ...base, posterUrl: 'https://example.com/poster.jpg' })).toEqual([]);
  });
});

describe('validateReviewInput', () => {
  it('accepts a rating with a comment', () => {
    expect(validateReviewInput({ rating: 4, comment: '  Great!  ' })).toEqual({ errors: [], value: { rating: 4, comment: 'Great!' } });
  });

  it.each([0, 6, 3.5, 'abc', null])('rejects the invalid rating %s', (rating) => {
    expect(validateReviewInput({ rating }).errors).toContain('Rating must be a whole number between 1 and 5');
  });

  it('rejects comments longer than 1000 characters', () => {
    expect(validateReviewInput({ rating: 3, comment: 'a'.repeat(1001) }).errors).toContain('Comment must have at most 1000 characters');
  });
});

describe('query helpers', () => {
  it('escapes regular-expression characters', () => {
    expect(escapeRegex('a.b*(c)')).toBe('a\\.b\\*\\(c\\)');
  });

  it('parses positive integers with a fallback and a maximum', () => {
    expect(parsePositiveInt('3', 1, 50)).toBe(3);
    expect(parsePositiveInt('-2', 1, 50)).toBe(1);
    expect(parsePositiveInt('999', 1, 50)).toBe(50);
    expect(parsePositiveInt(undefined, 12, 50)).toBe(12);
  });
});
