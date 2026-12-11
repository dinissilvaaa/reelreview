import { useState } from 'react';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = { sm: 'text-sm', md: 'text-xl', lg: 'text-3xl' } as const;
const STARS = [1, 2, 3, 4, 5];

export function StarRating({ value, onChange, size = 'md' }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);

  if (!onChange) {
    const rounded = Math.round(value);
    return (
      <span role="img" aria-label={`Rated ${value} out of 5`} className={`inline-flex ${SIZES[size]}`}>
        {STARS.map((star) => (
          <span key={star} aria-hidden="true" className={star <= rounded ? 'text-amber-400' : 'text-slate-600'}>
            ★
          </span>
        ))}
      </span>
    );
  }

  const display = hovered || value;
  return (
    <div role="radiogroup" aria-label="Rating" className={`inline-flex ${SIZES[size]}`} onMouseLeave={() => setHovered(0)}>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onFocus={() => setHovered(star)}
          onBlur={() => setHovered(0)}
          className={`px-0.5 transition-transform hover:scale-125 focus-visible:scale-125 focus-visible:outline-none ${
            star <= display ? 'text-amber-400' : 'text-slate-600'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
