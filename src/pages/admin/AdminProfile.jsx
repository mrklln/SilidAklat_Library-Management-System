import { useEffect, useState } from "react";
import { User, Mail, Phone, Lock, Save } from "lucide-react";
import InputField from "../../components/auth/InputField";
import ProfileSkeleton from "../../components/common/ProfileSkeleton";
import { useAuthStore } from "../../store/useAuthStore";

function Message({ type, children }) {
  if (!children) return null;

  const styles =
    type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700";

  return (
    <p
      role={type === "error" ? "alert" : "status"}
      className={`rounded-lg px-3 py-2 text-sm ${styles}`}
    >
      {children}
    </p>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function AdminProfile() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const changePassword = useAuthStore((s) => s.changePassword);

  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const unchanged =
    profile.name === (user?.name || "") &&
    profile.email === (user?.email || "") &&
    profile.phone === (user?.phone || "");

  const handleProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: "", text: "" });

    if (!profile.name.trim() || !profile.email.trim()) {
      setProfileMsg({
        type: "error",
        text: "Name and email are required.",
      });
      return;
    }

    const result = await updateProfile({
      name: profile.name.trim(),
      email: profile.email.trim(),
      phone: profile.phone.trim(),
    });

    if (result.ok) {
      const updated = useAuthStore.getState().user;
      setProfile({
        name: updated?.name || "",
        email: updated?.email || "",
        phone: updated?.phone || "",
      });
      setProfileMsg({ type: "success", text: "Profile updated." });
    } else {
      setProfileMsg({
        type: "error",
        text: result.message || "Profile update failed.",
      });
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: "", text: "" });

    if (!pw.current || !pw.next || !pw.confirm) {
      setPwMsg({
        type: "error",
        text: "Please fill in all password fields.",
      });
      return;
    }

    if (pw.next.length < 8) {
      setPwMsg({
        type: "error",
        text: "New password must be at least 8 characters.",
      });
      return;
    }

    if (pw.next !== pw.confirm) {
      setPwMsg({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    const result = await changePassword(pw.current, pw.next);

    if (result.ok) {
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg({ type: "success", text: "Password changed." });
    } else {
      setPwMsg({
        type: "error",
        text: result.message || "Password change failed.",
      });
    }
  };

  const initial = (user?.name || "?").charAt(0).toUpperCase();

  if (loading) {
    return <ProfileSkeleton />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-slate-600">Keep your information up to date.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <aside className="h-fit rounded-2xl bg-white p-6 text-center shadow-sm">
          <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-slate-700 text-4xl font-bold text-white">
            {initial}
          </span>
          <h2 className="mt-4 text-xl font-bold text-slate-900">{user?.name}</h2>
          <p className="break-all text-sm text-slate-600">{user?.email}</p>
          <span className="mt-3 inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
            {user?.role}
          </span>
        </aside>

        <div className="space-y-5">
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Personal Information
            </h2>

            <form
              onSubmit={handleProfile}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const form = e.currentTarget;
                const inputs = Array.from(
                  form.querySelectorAll("input, select, textarea")
                );
                const currentIndex = inputs.indexOf(document.activeElement);
                if (currentIndex === -1) return;
                e.preventDefault();
                if (currentIndex === inputs.length - 1) {
                  handleProfile(e);
                } else {
                  inputs[currentIndex + 1].focus();
                }
              }}
              className="mt-4 space-y-4"
            >
              <Field label="Full name">
                <InputField
                  Icon={User}
                  name="name"
                  placeholder="Full Name"
                  value={profile.name}
                  onChange={(e) =>
                    setProfile((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                  autoComplete="name"
                />
              </Field>

              <Field label="Email address">
                <InputField
                  Icon={Mail}
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={profile.email}
                  onChange={(e) =>
                    setProfile((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                  autoComplete="email"
                />
              </Field>

              <Field label="Contact number (optional)">
                <InputField
                  Icon={Phone}
                  type="tel"
                  name="phone"
                  placeholder="Contact Number"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile((current) => ({
                      ...current,
                      phone: e.target.value,
                    }))
                  }
                  autoComplete="tel"
                />
              </Field>

              <Message type={profileMsg.type}>{profileMsg.text}</Message>

              <button
                type="submit"
                disabled={unchanged}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-5 w-5" /> Save Changes
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Change Password
            </h2>

            <form
              onSubmit={handlePassword}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const form = e.currentTarget;
                const inputs = Array.from(
                  form.querySelectorAll("input, select, textarea")
                );
                const currentIndex = inputs.indexOf(document.activeElement);
                if (currentIndex === -1) return;
                e.preventDefault();
                if (currentIndex === inputs.length - 1) {
                  handlePassword(e);
                } else {
                  inputs[currentIndex + 1].focus();
                }
              }}
              className="mt-4 space-y-4"
            >
              <Field label="Current password">
                <InputField
                  Icon={Lock}
                  type="password"
                  name="current"
                  placeholder="Current Password"
                  value={pw.current}
                  onChange={(e) =>
                    setPw((current) => ({
                      ...current,
                      current: e.target.value,
                    }))
                  }
                  autoComplete="current-password"
                />
              </Field>

              <Field label="New password">
                <InputField
                  Icon={Lock}
                  type="password"
                  name="next"
                  placeholder="New Password"
                  value={pw.next}
                  onChange={(e) =>
                    setPw((current) => ({
                      ...current,
                      next: e.target.value,
                    }))
                  }
                  autoComplete="new-password"
                />
              </Field>

              <Field label="Confirm new password">
                <InputField
                  Icon={Lock}
                  type="password"
                  name="confirm"
                  placeholder="Confirm New Password"
                  value={pw.confirm}
                  onChange={(e) =>
                    setPw((current) => ({
                      ...current,
                      confirm: e.target.value,
                    }))
                  }
                  autoComplete="new-password"
                />
              </Field>

              <Message type={pwMsg.type}>{pwMsg.text}</Message>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900"
              >
                <Lock className="h-5 w-5" /> Update Password
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
