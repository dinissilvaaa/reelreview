import { Link } from 'react-router-dom';
import { Poster } from './Poster';
import { StarRating } from './StarRating';
import { formatDuration, formatRating } from '../utils/format';
import type { Movie } from '../types';

export function MovieCard({ movie }: { movie: Movie }) {
  return (
    <Link
      to={`/movies/${movie._id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:-translate-y-1 hover:border-amber-400/60 hover:shadow-xl hover:shadow-amber-400/5 focus-visible:outline-2 focus-visible:outline-amber-400"
    >
      <div className="overflow-hidden">
        <Poster title={movie.title} posterUrl={movie.posterUrl} className="transition duration-300 group-hover:scale-105" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug text-white group-hover:text-amber-300">{movie.title}</h3>
        <p className="text-xs text-slate-400">
          {movie.releaseYear}
          {movie.durationMinutes ? ` · ${formatDuration(movie.durationMinutes)}` : ''}
        </p>
        <div className="flex flex-wrap gap-1">
          {movie.genres.slice(0, 2).map((genre) => (
            <span key={genre} className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              {genre}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-1.5 pt-1 text-sm">
          {movie.reviewCount > 0 ? (
            <>
              <StarRating value={movie.averageRating} size="sm" />
              <span className="font-semibold text-amber-300">{formatRating(movie.averageRating)}</span>
              <span className="text-xs text-slate-500">({movie.reviewCount})</span>
            </>
          ) : (
            <span className="text-xs text-slate-500">No reviews yet</span>
          )}
        </div>
      </div>
    </Link>
  );
}
