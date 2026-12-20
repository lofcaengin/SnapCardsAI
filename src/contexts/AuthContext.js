import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { DEMO_MODE, DEMO_USER, demoSignedIn, setDemoSignedIn } from '../demo/demoMode';
import { resetDemoData } from '../demo/demoServices';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => (DEMO_MODE && demoSignedIn() ? DEMO_USER : null));
  const [loading, setLoading] = useState(!DEMO_MODE);

  // Demo builds: any login or signup opens the sample account. No Firebase.
  function enterDemo() {
    setDemoSignedIn(true);
    setCurrentUser(DEMO_USER);
    return Promise.resolve({ user: DEMO_USER });
  }

  function signup(email, password) {
    if (DEMO_MODE) return enterDemo();
    return createUserWithEmailAndPassword(auth, email, password);
  }

  function login(email, password) {
    if (DEMO_MODE) return enterDemo();
    return signInWithEmailAndPassword(auth, email, password);
  }

  function logout() {
    if (DEMO_MODE) {
      setDemoSignedIn(false);
      resetDemoData();
      setCurrentUser(null);
      return Promise.resolve();
    }
    return signOut(auth);
  }

  useEffect(() => {
    if (DEMO_MODE) return undefined;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
