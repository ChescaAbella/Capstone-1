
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

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

  // Load the latest profile and profile picture
  const refreshUserProfile = async (userData, authToken) => {
    if (!userData?.id || !authToken) return userData;

    try {
      const response = await fetch(
        `${API_BASE}/api/users/${userData.id}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'X-User-Id': String(userData.id),
          },
          cache: 'no-store',
        }
      );

      if (!response.ok) {
        console.warn('Could not load profile picture.');
        return userData;
      }

      const profile = await response.json();

      const updatedUser = {
        ...userData,
        ...profile,
        pictureUrl:
          profile.pictureUrl ||
          profile.photoUrl ||
          userData.pictureUrl ||
          userData.photoUrl ||
          null,
      };

      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      return updatedUser;
    } catch (error) {
      console.error('Profile refresh error:', error);
      return userData;
    }
  };

  // Restore saved session
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('authToken');

        if (!savedUser || !savedToken) return;

        const parsedUser = JSON.parse(savedUser);

        const validRole = ['STUDENT', 'TEACHER', 'ADMIN'].includes(
          parsedUser?.role?.toUpperCase()
        );

        if (!parsedUser?.id || !validRole) {
          localStorage.removeItem('user');
          localStorage.removeItem('authToken');
          return;
        }

        if (
          !import.meta.env.DEV &&
          savedToken.startsWith('dev-')
        ) {
          localStorage.removeItem('user');
          localStorage.removeItem('authToken');
          return;
        }

        setUser(parsedUser);
        setToken(savedToken);
        setIsAuthenticated(true);

        if (
          ['STUDENT', 'TEACHER'].includes(
            parsedUser.role.toUpperCase()
          )
        ) {
          await refreshUserProfile(parsedUser, savedToken);
        }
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

  // Save successful login
  const saveSession = (userData, authToken) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('authToken', authToken);

    setUser(userData);
    setToken(authToken);
    setIsAuthenticated(true);
  };

  // Update user information
  const updateUser = (updatedUser) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;

      const mergedUser = {
        ...currentUser,
        ...updatedUser,
        pictureUrl:
          updatedUser.pictureUrl ||
          updatedUser.photoUrl ||
          currentUser.pictureUrl ||
          currentUser.photoUrl ||
          null,
      };

      localStorage.setItem('user', JSON.stringify(mergedUser));

      return mergedUser;
    });
  };

  // Google login for Students and Teachers
  const loginWithGoogle = async (
    googleToken,
    expectedRole = 'STUDENT'
  ) => {
    setLoading(true);

    try {
      const result = await verifyGoogleToken(googleToken);
      const { user, token } = result;

      if (
        !user ||
        user.role?.toUpperCase() !== expectedRole.toUpperCase()
      ) {
        throw new Error(
          `This login is for ${expectedRole.toLowerCase()} accounts only.`
        );
      }

      if (!token) {
        throw new Error(
          'Backend did not return an authentication token.'
        );
      }

      saveSession(user, token);

      const updatedUser = await refreshUserProfile(user, token);

      return { success: true, user: updatedUser };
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
        `${API_BASE}/api/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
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
        throw new Error(
          'Backend did not return an authentication token.'
        );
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
    const currentRole = user?.role?.toUpperCase();

    setUser(null);
    setToken(null);
    setIsAuthenticated(false);

    localStorage.removeItem('user');
    localStorage.removeItem('authToken');

    return currentRole;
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
        setMockUser,
        updateUser,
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
