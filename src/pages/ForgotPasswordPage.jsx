import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, KeyRound, Mail } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import InputField from "../components/auth/InputField";
import { authAPI } from "../api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword({ email: email.trim() });
      setMessage(data.message || "If an account exists for that email, a password reset link has been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading="Forgot Password?"
      text="We will email you a secure link so you can choose a new password."
    >
      <div className="text-center">
        <KeyRound className="mx-auto h-16 w-16 text-slate-800" strokeWidth={1.6} />
        <h2 className="mt-3 text-4xl font-extrabold text-slate-900">Reset Password</h2>
        <p className="mt-2 text-slate-700">Enter the email linked to your account.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <InputField
          Icon={Mail}
          type="email"
          name="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        {message && (
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            {message}
          </p>
        )}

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
          {loading ? "Sending..." : "Send Reset Link"} <ArrowRight className="h-5 w-5" />
        </button>
      </form>

      <Link
        to="/login"
        className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        <ArrowLeft className="h-5 w-5" /> Back to Login
      </Link>
    </AuthLayout>
  );
}
