/**
 * État d'authentification (Zustand).
 */

import { create } from "zustand";
import { api, getToken, setToken } from "../lib/api";
import type { User } from "../lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Restaure la session au démarrage de l'application */
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => Promise<void>;
  logout: () => void;
}

interface AuthResponse {
  token: string;
  user: User;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: true,

  hydrate: async () => {
    if (!getToken()) {
      set({ loading: false, user: null });
      return;
    }
    try {
      const { user } = await api.get<{ user: User }>("/auth/me");
      set({ user, loading: false });
    } catch {
      setToken(null);
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { token, user } = await api.post<AuthResponse>("/auth/login", { email, password });
    setToken(token);
    set({ user });
  },

  register: async (input) => {
    const { token, user } = await api.post<AuthResponse>("/auth/register", input);
    setToken(token);
    set({ user });
  },

  logout: () => {
    setToken(null);
    set({ user: null });
  },
}));
