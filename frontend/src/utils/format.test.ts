import { describe, expect, it } from 'vitest';
import { formatDuration, formatRating, pluralize, titleToHue } from './format';

describe('formatDuration', () => {
  it.each([
    [148, '2h 28m'],
    [120, '2h'],
    [45, '45m'],
    [null, ''],
  ])('formats %s minutes as "%s"', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe('formatRating', () => {
  it('always shows one decimal', () => {
    expect(formatRating(4)).toBe('4.0');
    expect(formatRating(3.25)).toBe('3.3');
  });
});

describe('pluralize', () => {
  it('uses the singular only for exactly one', () => {
    expect(pluralize(1, 'review')).toBe('1 review');
    expect(pluralize(0, 'review')).toBe('0 reviews');
    expect(pluralize(5, 'movie')).toBe('5 movies');
  });
});

describe('titleToHue', () => {
  it('returns the same hue for the same title, between 0 and 359', () => {
    const hue = titleToHue('Inception');
    expect(titleToHue('Inception')).toBe(hue);
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(360);
  });
});
