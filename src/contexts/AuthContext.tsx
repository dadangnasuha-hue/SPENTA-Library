import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase/config';
import { ensureUserProfile, signInWithGoogle, signOutUser } from '../services/auth/authService';
import type { UserProfile } from '../types/library';
import { isStaffRole } from '../constants/library';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isStaff: boolean;
  loginWithGoogle: () => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const prof = await ensureUserProfile(firebaseUser);
          setProfile(prof);
        } catch (err) {
          console.error('Gagal memuat profil pengguna:', err);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = async () => {
    const prof = await signInWithGoogle();
    setProfile(prof);
    return prof;
  };

  const logout = async () => {
    await signOutUser();
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const prof = await ensureUserProfile(auth.currentUser);
    setProfile(prof);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isStaff: profile?.status === 'active' && isStaffRole(profile?.role),
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
