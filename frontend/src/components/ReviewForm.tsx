import { useState, type FormEvent } from 'react';
import { StarRating } from './StarRating';
import { Alert } from './Alert';
import { getErrorMessage } from '../api/client';
import { hasErrors, MAX_COMMENT_LENGTH, validateReview, type FieldErrors, type ReviewValues } from '../utils/validation';
import type { ReviewInput } from '../types';

interface ReviewFormProps {
  initialRating?: number;
  initialComment?: string;
  submitLabel: string;
  onSubmit: (input: ReviewInput) => Promise<void>;
  onCancel?: () => void;
}

export function ReviewForm({ initialRating = 0, initialComment = '', submitLabel, onSubmit, onCancel }: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [errors, setErrors] = useState<FieldErrors<ReviewValues>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateReview({ rating, comment });
    setErrors(validation);
    if (hasErrors(validation)) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit({ rating, comment: comment.trim() });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
      {serverError && <Alert type="error">{serverError}</Alert>}

      <div>
        <span className="label">Your rating</span>
        <StarRating
          value={rating}
          onChange={(value) => {
            setRating(value);
            setErrors((previous) => ({ ...previous, rating: undefined }));
          }}
          size="lg"
        />
        {errors.rating && <p className="field-error">{errors.rating}</p>}
      </div>

      <div>
        <label htmlFor="review-comment" className="label">
          Your review <span className="text-slate-500">(optional)</span>
        </label>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="What did you think about this movie?"
          className={`input resize-y ${errors.comment ? 'input-error' : ''}`}
        />
        <div className="mt-1 flex justify-between text-xs">
          <span className="field-error mt-0">{errors.comment}</span>
          <span className={comment.length > MAX_COMMENT_LENGTH ? 'text-red-400' : 'text-slate-500'}>
            {comment.length}/{MAX_COMMENT_LENGTH}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
