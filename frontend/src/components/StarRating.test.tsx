import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StarRating } from './StarRating';

describe('<StarRating />', () => {
  it('shows an accessible label in read-only mode', () => {
    render(<StarRating value={4} />);
    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeInTheDocument();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('calls onChange with the clicked star in interactive mode', () => {
    const handleChange = vi.fn();
    render(<StarRating value={0} onChange={handleChange} />);
    fireEvent.click(screen.getByRole('radio', { name: '3 stars' }));
    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('marks the selected star as checked', () => {
    render(<StarRating value={2} onChange={() => undefined} />);
    expect(screen.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '5 stars' })).toHaveAttribute('aria-checked', 'false');
  });
});
