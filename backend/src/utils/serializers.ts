import type { UserDocument } from '../models/User';
import type { UserRole } from '../constants/roles';

// What the API returns for a user
export interface PublicUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

/** Picks only the public fields of a user document. */
export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}
