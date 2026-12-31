import { Types } from 'mongoose';

/**
 * Compares two ids by value, not by text. The same ObjectId can be written
 * in upper or lower case ("64B7..." and "64b7..."), so `===` is not enough.
 * Both ids must be valid (see validateObjectId).
 */
export function isSameId(a: Types.ObjectId | string, b: Types.ObjectId | string): boolean {
  return new Types.ObjectId(a).equals(new Types.ObjectId(b));
}
