import type { UserRole } from '../constants/roles';

declare global {
  namespace Express {
    // Data about the logged-in user, available as req.user in protected routes
    interface AuthUser {
      id: string;
      username: string;
      role: UserRole;
    }

    // Merge our property into Express's own Request interface
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
