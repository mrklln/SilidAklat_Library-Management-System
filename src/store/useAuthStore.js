import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authAPI, usersAPI } from "../api";
import { setAuthToken } from "../api/client";


export const isSuperAdmin = (user) =>
  user?.email?.toLowerCase().trim() === "admin@library.com";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      register: async ({ name, email, password }) => {
        try {
          const result = await authAPI.register({ name, email, password });
          if (result.data.ok) {
            return { ok: true, user: result.data.user };
          }
          return { ok: false, message: result.data.message || "Registration failed." };
        } catch (err) {
          const msg = err.response?.data?.message || "Could not create your account. Please try again.";
          return { ok: false, message: msg };
        }
      },

      login: async (email, password) => {
        try {
          const result = await authAPI.login({ email, password });
          const { token, user } = result.data;
          setAuthToken(token);
          set({ token, user });
          return { ok: true, user };
        } catch (err) {
          const msg = err.response?.data?.message || (
            err.code === "ECONNABORTED"
              ? "The server took too long to respond. Please try again."
              : "Unable to connect to the server. Please check your connection and try again."
          );
          return { ok: false, message: msg };
        }
      },

      restoreAuth: () => {
        const { token, user } = get();
        if (token && user) {
          setAuthToken(token);
        }
      },

      updateProfile: async ({ name, email, phone }) => {
        const { user } = get();
        if (!user) return { ok: false, message: "You are not logged in." };

        try {
          const result = await usersAPI.updateProfileMe({ name, email, phone });
          set({ user: result.data.user });
          return { ok: true };
        } catch (err) {
          const msg = err.response?.data?.message || "Profile update failed.";
          return { ok: false, message: msg };
        }
      },

      changePassword: async (current, next) => {
        const { user } = get();
        if (!user) return { ok: false, message: "You are not logged in." };

        try {
          await usersAPI.changePasswordMe({ current, next });
          return { ok: true };
        } catch (err) {
          const msg = err.response?.data?.message || "Current password is incorrect.";
          return { ok: false, message: msg };
        }
      },

      logout: () => {
        setAuthToken(null);
        set({ token: null, user: null });
      },
    }),
    {
      name: "library-auth",
      partialize: (state) => ({ token: state.token, user: state.user }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          setAuthToken(state.token);
        }
      },
    }
  )
);
