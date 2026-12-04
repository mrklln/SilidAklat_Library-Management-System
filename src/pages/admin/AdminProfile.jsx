import { useEffect, useState } from "react";
import { User, Mail, Save } from "lucide-react";
import InputField from "../../components/auth/InputField";
import ProfileSkeleton from "../../components/common/ProfileSkeleton";
import { useAuthStore } from "../../store/useAuthStore";
import { usersAPI } from "../../api";

function Message({ type, children }) {
  if (!children) return null;
  const styles =
    type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700";
  return (
    <p role={type === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  );
}

export default function AdminProfile() {
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(true);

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
      setProfileMsg({ type: "error", text: "Name and email are required." });
      return;
    }

    try {
      const result = await usersAPI.updateProfileMe({
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      });
      setProfileMsg({
        type: "success",
        text: "Profile updated.",
      });
      setProfile({
        name: result.data.user.name,
        email: result.data.user.email,
        phone: result.data.user.phone || "",
      });
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: err.response?.data?.message || "Profile update failed.",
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
            <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>
            <form onSubmit={handleProfile} className="mt-4 space-y-4">
              <div className="space-y-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Full name</span>
                  <InputField
                    Icon={User}
                    name="name"
                    placeholder="Full Name"
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    autoComplete="name"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Email address</span>
                  <InputField
                    Icon={Mail}
                    type="email"
                    name="email"
                    placeholder="Email Address"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    autoComplete="email"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Contact number (optional)</span>
                  <InputField
                    Icon={Mail}
                    type="tel"
                    name="phone"
                    placeholder="Contact Number"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    autoComplete="tel"
                  />
                </label>
              </div>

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
        </div>
      </div>
    </div>
  );
}
