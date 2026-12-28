import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User, UserRole } from '@/types/library';
import { authService } from '@/services/authService';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; password: string; role: UserRole }) => Promise<User>;
  switchPreviewRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService.getCurrentUser().then((loaded) => {
      if (active) {
        setUser(loaded);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const loggedIn = await authService.login(email, password);
    setUser(loggedIn);
    return loggedIn;
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => {
    const created = await authService.register(input);
    setUser(created);
    return created;
  };

  const switchPreviewRole = async (role: UserRole) => {
    const switched = await authService.switchPreviewRole(role);
    setUser(switched);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, switchPreviewRole, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
