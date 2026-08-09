import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  signInWithPopup,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc 
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { UserProfile, AnalystRole, SiemDialect } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isOnboarded: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, role: AnalystRole, dialect: SiemDialect) => Promise<void>;
  googleLogin: () => Promise<void>;
  logout: () => Promise<void>;
  updateRole: (role: AnalystRole) => Promise<void>;
  updateDialect: (dialect: SiemDialect) => Promise<void>;
  completeOnboarding: (dialect: SiemDialect, role: AnalystRole) => void;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isOnboarded, setIsOnboarded] = useState<boolean>(() => {
    return localStorage.getItem('querylens_onboarded') === 'true';
  });

  // Helper to construct fallback profile
  const makeFallbackProfile = (firebaseUser: { uid: string; email?: string | null; displayName?: string | null }, fallbackRole: AnalystRole = 'senior', fallbackDialect: SiemDialect = 'spl'): UserProfile => {
    return {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Analyst',
      email: firebaseUser.email || '',
      role: fallbackRole,
      defaultDialect: fallbackDialect,
      siemOrg: 'Enterprise SOC Command'
    };
  };

  // Sync with Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            const data = userDoc.data();
            setUser({
              id: firebaseUser.uid,
              name: data.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Analyst',
              email: firebaseUser.email || data.email || '',
              role: (data.role as AnalystRole) || 'senior',
              defaultDialect: (data.defaultDialect as SiemDialect) || 'spl',
              siemOrg: data.siemOrg || 'Enterprise SOC Command'
            });
          } else {
            const fallback = makeFallbackProfile(firebaseUser);
            setUser(fallback);
            try {
              await setDoc(userDocRef, {
                email: fallback.email,
                name: fallback.name,
                role: fallback.role,
                defaultDialect: fallback.defaultDialect,
                siemOrg: fallback.siemOrg,
                createdAt: new Date().toISOString()
              });
            } catch (writeErr) {
              console.warn("Notice: Initial profile document write deferred:", writeErr);
            }
          }
        } catch (err: any) {
          console.warn("Notice: Using auth fallback for user profile:", err?.message || err);
          setUser(makeFallbackProfile(firebaseUser));
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const fallback = makeFallbackProfile(cred.user);

    try {
      const userDocRef = doc(db, 'users', cred.user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUser({
          id: cred.user.uid,
          name: data.name || cred.user.email?.split('@')[0] || 'Analyst',
          email: cred.user.email || data.email || email,
          role: (data.role as AnalystRole) || 'senior',
          defaultDialect: (data.defaultDialect as SiemDialect) || 'spl',
          siemOrg: data.siemOrg || 'Enterprise SOC Command'
        });
      } else {
        setUser(fallback);
        try {
          await setDoc(userDocRef, {
            email,
            name: fallback.name,
            role: fallback.role,
            defaultDialect: fallback.defaultDialect,
            siemOrg: fallback.siemOrg,
            createdAt: new Date().toISOString()
          });
        } catch (setErr) {
          console.warn("Notice: Could not write user doc on login:", setErr);
        }
      }
    } catch (firestoreErr) {
      console.warn("Notice: Firestore read error on login, using auth state:", firestoreErr);
      setUser(fallback);
    }
  };

  const signup = async (
    name: string, 
    email: string, 
    password: string, 
    role: AnalystRole, 
    dialect: SiemDialect
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const profile: UserProfile = {
      id: cred.user.uid,
      name: name || email.split('@')[0],
      email,
      role,
      defaultDialect: dialect,
      siemOrg: 'Enterprise SOC Command'
    };

    setUser(profile);
    setIsOnboarded(false);

    try {
      await setDoc(doc(db, 'users', cred.user.uid), {
        email,
        name: profile.name,
        role,
        defaultDialect: dialect,
        siemOrg: profile.siemOrg,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn("Notice: Could not write user doc on signup:", err);
    }
  };

  const googleLogin = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const fallback = makeFallbackProfile(cred.user);

    try {
      const userDocRef = doc(db, 'users', cred.user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUser({
          id: cred.user.uid,
          name: data.name || cred.user.displayName || 'Analyst',
          email: cred.user.email || '',
          role: (data.role as AnalystRole) || 'senior',
          defaultDialect: (data.defaultDialect as SiemDialect) || 'spl',
          siemOrg: data.siemOrg || 'Global Security Operations'
        });
      } else {
        setUser(fallback);
        try {
          await setDoc(userDocRef, {
            email: fallback.email,
            name: fallback.name,
            role: fallback.role,
            defaultDialect: fallback.defaultDialect,
            siemOrg: fallback.siemOrg,
            createdAt: new Date().toISOString()
          });
        } catch (setErr) {
          console.warn("Notice: Could not set user doc on Google login:", setErr);
        }
      }
    } catch (firestoreErr) {
      console.warn("Notice: Firestore read error on Google login, using auth state:", firestoreErr);
      setUser(fallback);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  const updateRole = async (role: AnalystRole) => {
    if (user) {
      setUser({ ...user, role });
      try {
        await updateDoc(doc(db, 'users', user.id), { role });
      } catch (err) {
        console.warn("Notice: Failed to update role in Firestore:", err);
      }
    }
  };

  const updateDialect = async (defaultDialect: SiemDialect) => {
    if (user) {
      setUser({ ...user, defaultDialect });
      try {
        await updateDoc(doc(db, 'users', user.id), { defaultDialect });
      } catch (err) {
        console.warn("Notice: Failed to update dialect in Firestore:", err);
      }
    }
  };

  const completeOnboarding = (defaultDialect: SiemDialect, role: AnalystRole) => {
    if (user) {
      updateDialect(defaultDialect);
      updateRole(role);
    }
    setIsOnboarded(true);
    localStorage.setItem('querylens_onboarded', 'true');
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isOnboarded,
        loading,
        login,
        signup,
        googleLogin,
        logout,
        updateRole,
        updateDialect,
        completeOnboarding,
        resetPassword
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
