import { useMemo, useState } from "react";
import { authApi } from "../api";
import { AuthContext } from "./auth-hooks";

const TOKEN_KEY = "taskflow_token";
const USER_KEY = "taskflow_user";

function readStoredUser() {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) || "null");
    return user && user.id ? user : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);

  const login = async (credentials) => {
    const result = await authApi.login(credentials);
    if (!result.token || !result.user) {
      throw new Error("The login response did not include a token and user.");
    }
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
    return result.user;
  };

  const register = (details) => authApi.register(details);

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token && user), login, register, logout }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
