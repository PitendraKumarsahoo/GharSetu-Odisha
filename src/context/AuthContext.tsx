import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleAuthProvider, testFirestoreConnection } from '../lib/firebase';
import { UserProfile } from '../types/marketplace';
import { getUserProfile } from '../lib/marketplaceService';

const BOOTSTRAP_ADMIN_EMAIL = 'sahoopitendrakumar@gmail.com';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadUserContext = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    try {
      const [userProf, adminSnap] = await Promise.all([
        getUserProfile(user.uid).catch(() => null),
        getDoc(doc(db, 'admins', user.uid)).catch(() => null),
      ]);
      setProfile(userProf);
      const emailAdmin =
        Boolean(user.emailVerified) &&
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
      const docAdmin = Boolean(user.emailVerified) && Boolean(adminSnap && adminSnap.exists());
      setIsAdmin(emailAdmin || docAdmin);
    } catch {
      setProfile(null);
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadUserContext(user);
      setLoading(false);
    });
    return () => unsub();
  }, [loadUserContext]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.';
      setAuthError(msg);
      throw err;
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  };

  const refreshProfile = async () => {
    await loadUserContext(auth.currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isAdmin,
        authError,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
