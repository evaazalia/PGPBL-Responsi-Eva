import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { ref, set, serverTimestamp } from 'firebase/database';
import { auth, db } from '@/lib/firebase';

type AuthCtx = {
  user: User | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
    });
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const register = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await set(ref(db, `users/${cred.user.uid}`), {
      name: name.trim(),
      email: email.trim(),
      created_at: serverTimestamp(),
    });
    // paksa state ikut berubah supaya displayName langsung terbaca
    setUser(Object.assign(Object.create(Object.getPrototypeOf(cred.user)), cred.user));
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateName = async (name: string) => {
    if (!auth.currentUser) return;
    await updateProfile(auth.currentUser, { displayName: name.trim() });
    await set(ref(db, `users/${auth.currentUser.uid}/name`), name.trim());
    setUser(Object.assign(Object.create(Object.getPrototypeOf(auth.currentUser)), auth.currentUser));
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  return (
    <Ctx.Provider value={{ user, initializing, login, register, logout, updateName, resetPassword }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return v;
}

export function authErrorMessage(e: any): string {
  switch (e?.code) {
    case 'auth/missing-email':
    case 'auth/invalid-email':
      return 'Format email-nya belum benar.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau password salah.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar, coba login aja.';
    case 'auth/weak-password':
      return 'Password minimal 6 karakter ya.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah, coba lagi.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan, tunggu sebentar lalu coba lagi.';
    default:
      return e?.message ?? 'Terjadi kesalahan, coba lagi.';
  }
}
