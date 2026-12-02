import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Mail, Lock, ArrowRight, UserPlus, Home } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import InputField from "../components/auth/InputField";
import { useAuthStore } from "../store/useAuthStore";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const successMessage = location.state?.message;

  const [form, setForm] = useState({ email: "", password: "", remember: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      // TEMPORARY: checks accounts saved in the browser. Later replace with:
      // const { data } = await api.post("/auth/login", form);
      const result = await login(form.email.trim(), form.password);

      if (!result.ok) {
        setError(result.message);
        return;
      }
      navigate(result.user.role === "admin" ? "/admin" : "/member");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Welcome Back!"
      text="Access your library account and continue your reading journey."
    >
      <div className="text-center">
        <BookOpen className="mx-auto h-16 w-16 text-slate-800" strokeWidth={1.6} />
        <h2 className="mt-3 text-4xl font-extrabold text-slate-900">Login</h2>
        <p className="mt-2 text-slate-700">Enter your credentials to access your account.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          const form = e.currentTarget;
          const emailInput = form.querySelector('input[name="email"]');
          const passwordInput = form.querySelector('input[name="password"]');
          if (document.activeElement === emailInput) {
            e.preventDefault();
            passwordInput.focus();
          } else if (document.activeElement === passwordInput) {
            e.preventDefault();
            handleSubmit(e);
          }
        }}
        className="mt-8 space-y-4"
      >
        <InputField Icon={Mail} type="email" name="email" placeholder="Email Address" value={form.email} onChange={handleChange} autoComplete="email"/>
        <InputField Icon={Lock} type="password" name="password" placeholder="Password" value={form.password} onChange={handleChange} autoComplete="current-password"/>

        {successMessage && (
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            {successMessage}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between text-sm text-slate-700">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              name="remember"
              checked={form.remember}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-400 accent-slate-800"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="hover:text-slate-900 hover:underline">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3.5 text-lg font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"} <ArrowRight className="h-5 w-5" />
        </button>
      </form>

      <div className="my-5 flex items-center gap-4 text-sm text-slate-600">
        <span className="h-px flex-1 bg-slate-300" />
        or
        <span className="h-px flex-1 bg-slate-300" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/register" className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
          <UserPlus className="h-5 w-5" /> Create Account
        </Link>
        <Link to="/" className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
          <Home className="h-5 w-5" /> Back to Home
        </Link>
      </div>

      <div className="mt-8 flex items-center gap-4 text-sm text-slate-700">
        <span className="h-px flex-1 bg-slate-300" />
        Knowledge Today, A Brighter Tomorrow
        <span className="h-px flex-1 bg-slate-300" />
      </div>
    </AuthLayout>
  );
}