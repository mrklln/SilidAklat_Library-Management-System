import axios from "axios";

let authToken = null;

// Initialize from localStorage for page refresh resilience.
// Zustand persist stores under key "library-auth" with shape { state: { token, ... }, version: 0 }.
if (typeof window !== "undefined") {
  try {
    const stored = localStorage.getItem("library-auth");
    if (stored) {
      const parsed = JSON.parse(stored);
      authToken = parsed.state?.token || null;
    }
  } catch {}
}

export function setAuthToken(token) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? '/api'
      : 'https://library-mangement-system-3eq2.onrender.com/api'),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      setAuthToken(null);
      if (typeof window !== "undefined" && window.location) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export default api;
