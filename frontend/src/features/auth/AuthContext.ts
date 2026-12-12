import { createContext } from 'react';
import type { AuthResponse, User } from '../../lib/api/types';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  bootError: unknown;
  retryBoot: () => void;
  signInSuccess: (res: AuthResponse) => void;
  logout: (returnTo?: string) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
