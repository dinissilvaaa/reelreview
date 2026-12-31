import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { GENRES, type Genre } from '../constants/genres';

const CURRENT_YEAR = new Date().getFullYear();

export interface IMovie {
  title: string;
  description: string;
  director: string;
  releaseYear: number;
  durationMinutes?: number;
  genres: Genre[];
  posterUrl: string;
  averageRating: number;
  reviewCount: number;
  ratingVersion?: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type MovieDocument = HydratedDocument<IMovie>;

const movieSchema = new Schema<IMovie>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [150, 'Title must have at most 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description must have at most 2000 characters'],
    },
    director: {
      type: String,
      required: [true, 'Director is required'],
      trim: true,
      maxlength: [100, 'Director must have at most 100 characters'],
    },
    releaseYear: {
      type: Number,
      required: [true, 'Release year is required'],
      min: [1888, 'Release year must be 1888 or later'], // 1888 = oldest surviving film
      max: [CURRENT_YEAR + 5, 'Release year is too far in the future'],
    },
    durationMinutes: {
      type: Number,
      min: [1, 'Duration must be at least 1 minute'],
      max: [600, 'Duration must be at most 600 minutes'],
    },
    genres: {
      type: [{ type: String, enum: { values: GENRES, message: '{VALUE} is not a valid genre' } }],
      validate: {
        validator: (value: string[]) => value.length >= 1 && value.length <= 5,
        message: 'A movie must have between 1 and 5 genres',
      },
    },
    posterUrl: {
      type: String,
      trim: true,
      default: '', // Empty string = the frontend shows a generated placeholder poster
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Goes up on every review change, see utils/movieStats.ts. Internal, never sent to the client
    ratingVersion: {
      type: Number,
      select: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true, versionKey: false },
);

movieSchema.index({ genres: 1 });
movieSchema.index({ title: 1 });
movieSchema.index({ averageRating: -1 });

export const Movie = model<IMovie>('Movie', movieSchema);
