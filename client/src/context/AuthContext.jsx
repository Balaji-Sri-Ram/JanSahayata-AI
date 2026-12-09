import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('jansahayata_token') || null);
  const [loading, setLoading] = useState(true);

  // Configure Axios defaults when token updates
  useEffect(() => {
    if (token) {
      localStorage.setItem('jansahayata_token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      localStorage.removeItem('jansahayata_token');
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Restore authenticated session on initial mount
  const restoreUser = useCallback(async () => {
    const storedToken = localStorage.getItem('jansahayata_token');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${storedToken}` },
        timeout: 5000,
      });
      if (response.data?.success && response.data.user) {
        const userData = response.data.user;
        if (userData.role === 'SUPER_ADMIN') {
          if (!userData.name || userData.name === 'Dr. Alok Verma, IAS') {
            userData.name = 'Phaniswar';
          }
          if (!userData.employeeId) {
            userData.employeeId = 'DIR-ADM-0001';
          }
        }
        setUser(userData);
        setToken(storedToken);
      } else {
        setUser(null);
        setToken(null);
        localStorage.removeItem('jansahayata_token');
      }
    } catch (err) {
      console.warn('[AuthContext] Session restore failed or expired:', err.message);
      setUser(null);
      setToken(null);
      localStorage.removeItem('jansahayata_token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreUser();
  }, [restoreUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('jansahayata:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('jansahayata:unauthorized', handleUnauthorized);
  }, []);

  // Citizen Login
  const login = async (email, password, turnstileToken) => {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
      ...(turnstileToken ? { turnstileToken } : {})
    });
    if (res.data?.success) {
      const userData = res.data.user;
      if (userData?.role === 'SUPER_ADMIN') {
        if (!userData.name || userData.name === 'Dr. Alok Verma, IAS') {
          userData.name = 'Phaniswar';
        }
        if (!userData.employeeId) {
          userData.employeeId = 'DIR-ADM-0001';
        }
      }
      setToken(res.data.token);
      setUser(userData);
      localStorage.setItem('jansahayata_token', res.data.token);
      return res.data;
    }
    throw new Error(res.data?.message || 'Login failed');
  };

  // Staff / Official Login (Employees & Super Admins)
  const applyAuthenticatedSession = (data) => {
    const userData = data.user;
    if (userData?.role === 'SUPER_ADMIN') {
      if (!userData.name || userData.name === 'Dr. Alok Verma, IAS') {
        userData.name = 'Phaniswar';
      }
      if (!userData.employeeId) {
        userData.employeeId = 'DIR-ADM-0001';
      }
    }
    setToken(data.token);
    setUser(userData);
    localStorage.setItem('jansahayata_token', data.token);
    return data;
  };

  const TRUST_STORAGE_KEY = 'jansahayata_2fa_trust_tokens';

  const getStoredTwoFactorTrustTokens = () => {
    try {
      const raw = localStorage.getItem(TRUST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((t) => typeof t === 'string' && t.trim()) : [];
    } catch {
      return [];
    }
  };

  const saveTwoFactorTrustToken = (trustToken, userId) => {
    if (!trustToken) return;
    try {
      const existing = getStoredTwoFactorTrustTokens();
      const filtered = existing.filter((t) => {
        if (t === trustToken) return false;
        try {
          const payload = JSON.parse(atob(t.split('.')[1]));
          if (payload?.exp && payload.exp * 1000 < Date.now()) return false;
          if (userId && payload?.userId && String(payload.userId) === String(userId)) return false;
          return true;
        } catch {
          return false;
        }
      });
      const updated = [trustToken, ...filtered].slice(0, 10);
      localStorage.setItem(TRUST_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const staffLogin = async (email, password, turnstileToken) => {
    const twoFactorTrustTokens = getStoredTwoFactorTrustTokens();
    const res = await axios.post(`${API_BASE_URL}/auth/staff-login`, {
      email,
      password,
      ...(turnstileToken ? { turnstileToken } : {}),
      ...(twoFactorTrustTokens.length > 0 ? { twoFactorTrustTokens } : {})
    });
    if (res.data?.success) {
      if (res.data.requiresTwoFactorSetup || res.data.requiresTwoFactor) {
        return res.data;
      }
      return applyAuthenticatedSession(res.data);
    }
    throw new Error(res.data?.message || 'Staff authentication failed');
  };

  const verifyStaffTwoFactorSetup = async (twoFactorToken, code) => {
    const res = await axios.post(`${API_BASE_URL}/auth/staff-2fa/setup-verify`, {
      twoFactorToken,
      code
    });
    if (res.data?.success && res.data.token) {
      if (res.data.twoFactorTrustToken) {
        saveTwoFactorTrustToken(res.data.twoFactorTrustToken, res.data.user?._id);
      }
      return applyAuthenticatedSession(res.data);
    }
    throw new Error(res.data?.message || 'Two-factor setup verification failed');
  };

  const verifyStaffTwoFactor = async (twoFactorToken, code) => {
    const res = await axios.post(`${API_BASE_URL}/auth/staff-2fa/verify`, {
      twoFactorToken,
      code
    });
    if (res.data?.success && res.data.token) {
      if (res.data.twoFactorTrustToken) {
        saveTwoFactorTrustToken(res.data.twoFactorTrustToken, res.data.user?._id);
      }
      return applyAuthenticatedSession(res.data);
    }
    throw new Error(res.data?.message || 'Two-factor verification failed');
  };

  // Citizen Registration
  const register = async (userData) => {
    const res = await axios.post(`${API_BASE_URL}/auth/register`, userData);
    if (res.data?.success) {
      const userData = res.data.user;
      if (userData?.role === 'SUPER_ADMIN') {
        if (!userData.name || userData.name === 'Dr. Alok Verma, IAS') {
          userData.name = 'Phaniswar';
        }
        if (!userData.employeeId) {
          userData.employeeId = 'DIR-ADM-0001';
        }
      }
      setToken(res.data.token);
      setUser(userData);
      localStorage.setItem('jansahayata_token', res.data.token);
      return res.data;
    }
    throw new Error(res.data?.message || 'Registration failed');
  };

  // Logout
  const logout = async () => {
    try {
      if (token) {
        await axios.post(`${API_BASE_URL}/auth/logout`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('jansahayata_token');
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  const role = user?.role || null;
  const isAuthenticated = !!user;
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const isEmployee = role === 'EMPLOYEE';
  const isCitizen = role === 'CITIZEN';

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const setAuthData = useCallback((newToken, newUser) => {
    if (newToken) {
      setToken(newToken);
      localStorage.setItem('jansahayata_token', newToken);
    }
    if (newUser) {
      setUser(newUser);
    }
  }, []);

  const value = {
    user,
    token,
    role,
    loading,
    isAuthenticated,
    isSuperAdmin,
    isEmployee,
    isCitizen,
    login,
    staffLogin,
    verifyStaffTwoFactorSetup,
    verifyStaffTwoFactor,
    register,
    logout,
    updateUser,
    setAuthData,
    refreshUser: restoreUser
  };

  return (
    <AuthContext.Provider value={value}>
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
