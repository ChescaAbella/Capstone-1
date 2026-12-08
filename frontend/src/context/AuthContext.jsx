
import { createContext, useState, useContext, useEffect } from 'react';
import { verifyGoogleToken } from '../services/googleOAuth';

import {
  mockUser,
  mockTeacherUser,
  mockAdminUser
} from '../services/mockApi';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  // Restore the saved session when the app starts or refreshes
  useEffect(() => {
    const restoreSession = () => {
      try {
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('authToken');

        if (!savedUser || !savedToken) {
          return;
        }

        const parsedUser = JSON.parse(savedUser);

        const validRole = ['STUDENT', 'TEACHER', 'ADMIN'].includes(
          parsedUser?.role?.toUpperCase()
        );

        if (!parsedUser?.id || !validRole) {
          localStorage.removeItem('user');
          localStorage.removeItem('authToken');
          return;
        }

        const isMockSession =
          import.meta.env.DEV && savedToken.startsWith('dev-');

        if (!isMockSession && savedToken.startsWith('dev-')) {
          localStorage.removeItem('user');
          localStorage.removeItem('authToken');
          return;
        }

        // Restore the user and token
        setUser(parsedUser);
        setToken(savedToken);
        setIsAuthenticated(true);

      } catch (error) {
        console.error('Failed to restore session:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('authToken');
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Save a successful login
  const saveSession = (userData, authToken) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('authToken', authToken);

    setUser(userData);
    setToken(authToken);
    setIsAuthenticated(true);
  };

  // Google login for Students and Teachers
  // Google login with role validation
const loginWithGoogle = async (googleToken, expectedRole = 'STUDENT') => {
  setLoading(true);

  try {
    const result = await verifyGoogleToken(googleToken);
    const { user, token } = result;

    if (!user || user.role?.toUpperCase() !== expectedRole.toUpperCase()) {
      throw new Error(
        `This login is for ${expectedRole.toLowerCase()} accounts only.`
      );
    }

    if (!token) {
      throw new Error('Backend did not return an authentication token.');
    }

    saveSession(user, token);

    return { success: true, user };

  } catch (error) {
    throw new Error(error.message || 'Google login failed.');
  } finally {
    setLoading(false);
  }
};

  // Admin email/password login
  const loginWithEmailPassword = async (
    email,
    password,
    expectedRole = 'ADMIN'
  ) => {
    setLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || 'Login failed.'
        );
      }

      const { user, token } = result;

      if (!user || user.role !== expectedRole) {
        throw new Error(
          `This login is for ${expectedRole.toLowerCase()} accounts only.`
        );
      }

      if (!token) {
        throw new Error('Backend did not return an authentication token.');
      }

      saveSession(user, token);

      return { success: true, user };
    } catch (error) {
      throw new Error(error.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Development mock login
  const setMockUser = (role) => {
    if (!import.meta.env.DEV) {
      console.warn('Mock login is only available in development.');
      return;
    }

    let selectedUser;

    switch (role.toLowerCase()) {
      case 'student':
        selectedUser = mockUser;
        break;
      case 'teacher':
        selectedUser = mockTeacherUser;
        break;
      case 'admin':
        selectedUser = mockAdminUser;
        break;
      default:
        console.error('Invalid mock user role:', role);
        return;
    }

    saveSession(selectedUser, `dev-${role.toLowerCase()}-token`);
  };

  // Logout
  const logout = () => {
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);

    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        token,
        logout,
        loginWithGoogle,
        loginWithEmailPassword,
        setMockUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};
