import { createContext, useContext, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [admin, setAdmin] = useState(() => JSON.parse(localStorage.getItem('admin') || 'null'));

  const login = async (email, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('token', r.token);
    localStorage.setItem('admin', JSON.stringify(r.admin));
    setToken(r.token);
    setAdmin(r.admin);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    setToken(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ token, admin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// Igual que api(), pero manda el token y cierra sesión si el back responde 401 (token vencido)
export function useAdminApi() {
  const { token, logout } = useAuth();
  return async (path, opts = {}) => {
    try {
      return await api(path, { ...opts, token });
    } catch (err) {
      if (err.status === 401) logout();
      throw err;
    }
  };
}