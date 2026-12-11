import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteReview, fetchMyReviews } from '../api/reviewApi';
import { getErrorMessage } from '../api/client';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Poster } from '../components/Poster';
import { StarRating } from '../components/StarRating';
import { Spinner } from '../components/Spinner';
import { Alert } from '../components/Alert';
import { formatDate, pluralize } from '../utils/format';
import type { MyReview } from '../types';

interface MyReviewsState {
  loaded: boolean;
  reviews: MyReview[];
  error: string;
}

export function MyReviewsPage() {
  useDocumentTitle('My reviews');
  const [state, setState] = useState<MyReviewsState>({ loaded: false, reviews: [], error: '' });
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let ignore = false;
    fetchMyReviews()
      .then((reviews) => {
        if (!ignore) setState({ loaded: true, reviews, error: '' });
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ loaded: true, reviews: [], error: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (review: MyReview) => {
    const title = review.movie?.title ?? 'this movie';
    if (!window.confirm(`Delete your review of "${title}"?`)) return;
    setActionError('');
    try {
      await deleteReview(review._id);
      setState((previous) => ({ ...previous, reviews: previous.reviews.filter((item) => item._id !== review._id) }));
      setNotice(`Your review of "${title}" was deleted.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  if (!state.loaded) return <Spinner label="Loading your reviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white">My reviews</h1>
        <p className="mt-1 text-slate-400">{pluralize(state.reviews.length, 'review')} written by you.</p>
      </div>

      {state.error && <Alert type="error">{state.error}</Alert>}
      {actionError && (
        <Alert type="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}
      {notice && (
        <Alert type="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      {!state.error && state.reviews.length === 0 && (
        <div className="card py-12 text-center">
          <p className="text-slate-300">You have not reviewed any movie yet.</p>
          <Link to="/" className="btn btn-primary mt-4">
            Browse movies
          </Link>
        </div>
      )}

      <ul className="space-y-4">
        {state.reviews.map((review) => (
          <li key={review._id} className="card flex gap-4">
            <div className="w-20 shrink-0 overflow-hidden rounded-lg">
              <Poster title={review.movie?.title ?? 'Deleted movie'} posterUrl={review.movie?.posterUrl} compact />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              {review.movie ? (
                <Link to={`/movies/${review.movie._id}`} className="text-lg font-semibold text-white hover:text-amber-300">
                  {review.movie.title} <span className="text-sm font-normal text-slate-500">({review.movie.releaseYear})</span>
                </Link>
              ) : (
                <p className="text-lg font-semibold text-slate-500">Deleted movie</p>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <StarRating value={review.rating} size="sm" />
                <span>{formatDate(review.updatedAt)}</span>
              </div>
              {review.comment && <p className="line-clamp-3 text-sm text-slate-300">{review.comment}</p>}
              <div className="flex gap-2 pt-1">
                {review.movie && (
                  <Link to={`/movies/${review.movie._id}`} className="btn btn-secondary px-3 py-1">
                    View / edit
                  </Link>
                )}
                <button type="button" className="btn btn-danger px-3 py-1" onClick={() => void handleDelete(review)}>
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
