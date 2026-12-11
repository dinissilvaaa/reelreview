import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

// Shape of a review document as stored in MongoDB
export interface IReview {
  movie: Types.ObjectId;
  user: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewDocument = HydratedDocument<IReview>;

const reviewSchema = new Schema<IReview>(
  {
    movie: {
      type: Schema.Types.ObjectId,
      ref: 'Movie',
      required: [true, 'Movie is required'],
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [1000, 'Comment must have at most 1000 characters'],
      default: '',
    },
  },
  { timestamps: true, versionKey: false },
);

// Unique compound index: the pair (movie, user) can only appear once
reviewSchema.index({ movie: 1, user: 1 }, { unique: true });

export const Review = model<IReview>('Review', reviewSchema);
