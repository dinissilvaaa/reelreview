import { StarRating } from './StarRating';
import { formatDate } from '../utils/format';
import type { Review } from '../types';

interface ReviewItemProps {
  review: Review;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function ReviewItem({ review, canEdit, canDelete, onEdit, onDelete }: ReviewItemProps) {
  const edited = review.updatedAt !== review.createdAt;

  return (
    <article className="card">
      <header className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/20 font-bold text-amber-300 uppercase" aria-hidden="true">
          {review.user.username.charAt(0)}
        </span>
        <div className="mr-auto">
          <p className="font-semibold text-white">{review.user.username}</p>
          <p className="text-xs text-slate-500">
            {formatDate(review.createdAt)}
            {edited && ' · edited'}
          </p>
        </div>
        <StarRating value={review.rating} size="sm" />
      </header>

      {review.comment && <p className="mt-3 whitespace-pre-line text-slate-300">{review.comment}</p>}

      {(canEdit || canDelete) && (
        <div className="mt-4 flex gap-2">
          {canEdit && (
            <button type="button" className="btn btn-secondary px-3 py-1" onClick={onEdit}>
              Edit
            </button>
          )}
          {canDelete && (
            <button type="button" className="btn btn-danger px-3 py-1" onClick={onDelete}>
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}
