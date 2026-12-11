import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

/**
 * Factory: validateObjectId('id') checks req.params.id,
 * validateObjectId('movieId') checks req.params.movieId, etc.
 */
export function validateObjectId(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value)) {
      res.status(400).json({ message: `Invalid ${paramName}: must be a 24-character hexadecimal id` });
      return;
    }
    next();
  };
}
