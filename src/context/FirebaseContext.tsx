import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  profileReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (nextUser) => {
        setUser(nextUser);
        setProfileReady(false);
        setAuthReady(true);

        if (nextUser) {
          const userRef = doc(db, 'users', nextUser.uid);
          try {
            const snap = await getDoc(userRef);
            if (!snap.exists()) {
              await setDoc(userRef, {
                uid: nextUser.uid,
                displayName: (nextUser.displayName || 'Empreendedor').slice(0, 120),
                email: (nextUser.email || 'conta@usuario.com').slice(0, 160),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            setProfileReady(true);
          } catch (error) {
            try {
              handleFirestoreError(error, OperationType.WRITE, `users/${nextUser.uid}`);
            } catch (wrapped) {
              setAuthError(
                wrapped instanceof Error
                  ? wrapped.message
                  : 'Erro ao inicializar perfil do usuário.'
              );
            }
          }
        } else {
          setProfileReady(false);
        }
      },
      (error) => {
        setAuthError(error?.message || 'Erro na autenticação.');
        setAuthReady(true);
      }
    );

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível entrar com o Google.';
      setAuthError(message);
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        profileReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseAuth() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  }
  return ctx;
}
