import { createContext } from 'react';
import type { User } from '../types';

// Everything components can read/do through useAuth()
export interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

// null by default: useAuth() throws a clear error if a component is outside <AuthProvider>
export const AuthContext = createContext<AuthContextValue | null>(null);
