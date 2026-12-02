import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, KeyRound, Lock } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import InputField from "../components/auth/InputField";
import { authAPI } from "../api";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState(token ? "checking" : "invalid");
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;

    authAPI
      .validateResetToken(token)
      .then(({ data }) => {
        if (active) setStatus(data.valid ? "ready" : "invalid");
      })
      .catch(() => {
        if (active) setStatus("invalid");
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await authAPI.resetPassword({ token, password: form.password });
      navigate("/login", {
        state: { message: data.message || "Your password has been reset. You can now log in." },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset the password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Choose a New Password"
      text="Create a strong password to keep your library account secure."
    >
      <div className="text-center">
        <KeyRound className="mx-auto h-16 w-16 text-slate-800" strokeWidth={1.6} />
        <h2 className="mt-3 text-4xl font-extrabold text-slate-900">New Password</h2>
        <p className="mt-2 text-slate-700">Enter and confirm your new password below.</p>
      </div>

      {status === "checking" && (
        <p className="mt-8 rounded-lg bg-slate-100 px-3 py-3 text-center text-sm text-slate-700">
          Checking your reset link...
        </p>
      )}

      {status === "invalid" && (
        <div className="mt-8 space-y-4">
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            This reset link is invalid or has expired. Please request a new one.
          </p>
          <Link
            to="/forgot-password"
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
          >
            Request a New Link
          </Link>
        </div>
      )}

      {status === "ready" && (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <InputField
            Icon={Lock}
            type="password"
            name="password"
            placeholder="New Password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
          />
          <InputField
            Icon={Lock}
            type="password"
            name="confirmPassword"
            placeholder="Confirm New Password"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
          />

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3.5 text-lg font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:opacity-60"
          >
            {loading ? "Saving..." : "Reset Password"} <ArrowRight className="h-5 w-5" />
          </button>
        </form>
      )}

      <Link
        to="/login"
        className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        <ArrowLeft className="h-5 w-5" /> Back to Login
      </Link>
    </AuthLayout>
  );
}
