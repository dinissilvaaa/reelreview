import { useState, type FormEvent } from 'react';
import type { SortOption } from '../types';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Recently added',
  rating: 'Best rated',
  popular: 'Most reviewed',
  year: 'Release year',
  title: 'Title (A-Z)',
};

interface MovieFiltersProps {
  search: string;
  genre: string;
  sort: SortOption;
  genres: string[];
  onSearch: (text: string) => void;
  onGenreChange: (genre: string) => void;
  onSortChange: (sort: SortOption) => void;
}

export function MovieFilters({ search, genre, sort, genres, onSearch, onGenreChange, onSortChange }: MovieFiltersProps) {
  const [text, setText] = useState(search);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={handleSubmit} className="flex flex-1 gap-2" role="search">
          <label htmlFor="movie-search" className="sr-only">
            Search by title or director
          </label>
          <input
            id="movie-search"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search by title or director..."
            maxLength={100}
            className="input"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>

        <label className="flex items-center gap-2 text-sm text-slate-400">
          <span className="whitespace-nowrap">Sort by</span>
          <select value={sort} onChange={(event) => onSortChange(event.target.value as SortOption)} className="input w-auto">
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Filter by genre">
        {['', ...genres].map((item) => {
          const active = item === genre;
          return (
            <button
              key={item || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => onGenreChange(item)}
              className={`shrink-0 rounded-full border px-3 py-1 text-sm transition ${
                active
                  ? 'border-amber-400 bg-amber-400 font-semibold text-slate-950'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              {item || 'All genres'}
            </button>
          );
        })}
      </div>
    </div>
  );
}
