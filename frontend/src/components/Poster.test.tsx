import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Poster } from './Poster';

describe('<Poster />', () => {
  it('renders a placeholder when there is no poster URL', () => {
    render(<Poster title="Inception" posterUrl="" />);
    expect(screen.getByRole('img', { name: 'Placeholder poster for Inception' })).toBeInTheDocument();
    expect(screen.getByText('Inception')).toBeInTheDocument();
  });

  it('renders the image and falls back to the placeholder if it fails to load', () => {
    render(<Poster title="Up" posterUrl="https://example.com/up.jpg" />);
    const image = screen.getByRole('img', { name: 'Poster of Up' });
    expect(image).toHaveAttribute('src', 'https://example.com/up.jpg');
    fireEvent.error(image);
    expect(screen.getByRole('img', { name: 'Placeholder poster for Up' })).toBeInTheDocument();
  });
});
