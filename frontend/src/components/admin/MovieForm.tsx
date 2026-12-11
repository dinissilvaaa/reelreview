import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { FormField } from '../FormField';
import { Poster } from '../Poster';
import { Alert } from '../Alert';
import { getErrorMessage } from '../../api/client';
import { ALLOWED_POSTER_TYPES, hasErrors, validateMovieForm, type FieldErrors } from '../../utils/validation';
import type { Movie, MovieFormValues } from '../../types';

interface MovieFormProps {
  genres: string[];
  movie?: Movie;
  onSubmit: (values: MovieFormValues) => Promise<void>;
  onCancel: () => void;
}

// Converts a movie (or nothing) into form values (inputs work with strings)
function toFormValues(movie?: Movie): MovieFormValues {
  return {
    title: movie?.title ?? '',
    description: movie?.description ?? '',
    director: movie?.director ?? '',
    releaseYear: movie ? String(movie.releaseYear) : '',
    durationMinutes: movie?.durationMinutes ? String(movie.durationMinutes) : '',
    genres: movie?.genres ?? [],
    posterUrl: movie?.posterUrl ?? '',
    posterFile: null,
  };
}

export function MovieForm({ genres, movie, onSubmit, onCancel }: MovieFormProps) {
  const [values, setValues] = useState<MovieFormValues>(() => toFormValues(movie));
  const [errors, setErrors] = useState<FieldErrors<MovieFormValues>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Temporary local URL so the chosen image can be previewed before uploading
  const previewUrl = useMemo(() => (values.posterFile ? URL.createObjectURL(values.posterFile) : ''), [values.posterFile]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Text inputs and textarea share one handler (keyed by the "name" attribute)
  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const toggleGenre = (genre: string) => {
    setErrors((previous) => ({ ...previous, genres: undefined }));
    setValues((previous) => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter((item) => item !== genre)
        : [...previous.genres, genre],
    }));
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setValues((previous) => ({ ...previous, posterFile: file }));
    setErrors((previous) => ({ ...previous, posterFile: undefined, posterUrl: undefined }));
  };

  const clearFile = () => {
    setValues((previous) => ({ ...previous, posterFile: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateMovieForm(values);
    setErrors(validation);
    if (hasErrors(validation)) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit(values);
    } catch (error) {
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  const inputProps = (name: 'title' | 'director' | 'releaseYear' | 'durationMinutes' | 'posterUrl') => ({
    id: `movie-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `movie-${name}-error` : undefined,
    className: `input ${errors[name] ? 'input-error' : ''}`,
  });

  return (
    <form onSubmit={handleSubmit} className="card space-y-5" noValidate>
      <h2 className="text-xl font-bold text-white">{movie ? `Edit "${movie.title}"` : 'Add a new movie'}</h2>

      {serverError && <Alert type="error">{serverError}</Alert>}

      <div className="grid gap-6 md:grid-cols-[1fr_160px]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField id="movie-title" label="Title *" error={errors.title}>
              <input type="text" maxLength={150} {...inputProps('title')} />
            </FormField>
          </div>
          <FormField id="movie-director" label="Director *" error={errors.director}>
            <input type="text" maxLength={100} {...inputProps('director')} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField id="movie-releaseYear" label="Year *" error={errors.releaseYear}>
              <input type="number" inputMode="numeric" min={1888} {...inputProps('releaseYear')} />
            </FormField>
            <FormField id="movie-durationMinutes" label="Minutes" error={errors.durationMinutes}>
              <input type="number" inputMode="numeric" min={1} max={600} {...inputProps('durationMinutes')} />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField id="movie-description" label="Synopsis *" error={errors.description}>
              <textarea
                id="movie-description"
                name="description"
                rows={4}
                maxLength={2000}
                value={values.description}
                onChange={handleChange}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'movie-description-error' : undefined}
                className={`input resize-y ${errors.description ? 'input-error' : ''}`}
              />
            </FormField>
          </div>
        </div>

        <div className="mx-auto w-40 md:w-full">
          <span className="label">Preview</span>
          <Poster title={values.title || 'New movie'} posterUrl={previewUrl || values.posterUrl} className="rounded-lg" />
        </div>
      </div>

      <fieldset>
        <legend className="label">Genres * (1-5)</legend>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => {
            const selected = values.genres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleGenre(genre)}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  selected ? 'border-amber-400 bg-amber-400 font-semibold text-slate-950' : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
        {errors.genres && <p className="field-error">{errors.genres}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="movie-poster-file" label="Upload poster (JPG, PNG, WEBP, GIF · max 2 MB)" error={errors.posterFile}>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              id="movie-poster-file"
              type="file"
              accept={ALLOWED_POSTER_TYPES.join(',')}
              onChange={handleFile}
              className="block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-slate-100 hover:file:bg-slate-600"
            />
            {values.posterFile && (
              <button type="button" className="btn btn-ghost px-2" onClick={clearFile} aria-label="Remove selected file">
                ✕
              </button>
            )}
          </div>
        </FormField>
        <FormField id="movie-posterUrl" label="...or poster URL" error={errors.posterUrl} hint={values.posterFile ? 'Ignored while a file is selected' : 'Leave empty for a generated placeholder'}>
          <input type="url" placeholder="https://..." disabled={Boolean(values.posterFile)} {...inputProps('posterUrl')} />
        </FormField>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : movie ? 'Save changes' : 'Add movie'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>
    </form>
  );
}
