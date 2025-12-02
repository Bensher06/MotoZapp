import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('motozapp-user');
        if (stored) {
          setUser(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Failed to load user from storage', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistUser = async (value) => {
    setUser(value);
    if (value) {
      await AsyncStorage.setItem('motozapp-user', JSON.stringify(value));
    } else {
      await AsyncStorage.removeItem('motozapp-user');
    }
  };

  const login = async ({ email }) => {
    await persistUser({ email, needsSetup: true });
  };

  const signup = async ({ email }) => {
    await persistUser({ email, needsSetup: true });
  };

  const completeProfile = async (profileData) => {
    await persistUser({ ...profileData, needsSetup: false });
  };

  const logout = async () => {
    await persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        completeProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}


