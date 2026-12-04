import { useEffect, useState } from "react";
import {
  BookOpen,
  Users,
  ClipboardList,
  CalendarDays,
  CreditCard,
  RefreshCw,
  Save,
} from "lucide-react";
import { reportsAPI } from "../../api";
import SettingsSkeleton from "../../components/common/SettingsSkeleton";
import StatCard from "../../components/member/StatCard";

const peso = (n) => `₱${Number(n || 0).toLocaleString()}`;

export default function AdminSettings() {
  const [settings, setSettings] = useState({ loan_days: 14, fine_per_day: 5 });
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    let cancelled = false;

    reportsAPI
      .get()
      .then(({ data }) => {
        if (cancelled) return;
        setStatistics(data);
        setSettings({
          loan_days: Number(data.loan_days),
          fine_per_day: Number(data.fine_per_day),
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setMsg({
            type: "error",
            text:
              err.response?.data?.message ||
              "Failed to load reports and settings.",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleSave = async (e) => {
    e.preventDefault();
    const loanDays = Number(settings.loan_days);
    const finePerDay = Number(settings.fine_per_day);

    if (
      settings.loan_days === "" ||
      settings.fine_per_day === "" ||
      !Number.isInteger(loanDays) ||
      loanDays < 1 ||
      !Number.isInteger(finePerDay) ||
      finePerDay < 0
    ) {
      setMsg({
        type: "error",
        text: "Loan period must be a positive whole number and fine per day must be a non-negative whole number.",
      });
      return;
    }

    setSaving(true);
    setMsg({ type: "", text: "" });

    try {
      const { data } = await reportsAPI.updateSettings({
        loan_days: loanDays,
        fine_per_day: finePerDay,
      });

      setSettings({
        loan_days: Number(data.loan_days),
        fine_per_day: Number(data.fine_per_day),
      });
      setStatistics(
        (current) =>
          current && {
            ...current,
            loan_days: Number(data.loan_days),
            fine_per_day: Number(data.fine_per_day),
          }
      );
      setMsg({ type: "success", text: "Loan rules saved." });
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Failed to save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Reports & Settings
        </h1>
        <p className="text-slate-600">
          View library statistics and configure loan rules.
        </p>
      </div>

      {msg.text && (
        <div
          role={msg.type === "error" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${
            msg.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          <span>{msg.text}</span>
          {msg.type === "error" && !statistics && (
            <button
              type="button"
              onClick={() => {
                setMsg({ type: "", text: "" });
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white transition hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          )}
        </div>
      )}

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Library Statistics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            Icon={BookOpen}
            value={statistics?.total_books ?? "—"}
            label="Total Books"
            tone="slate"
          />
          <StatCard
            Icon={Users}
            value={statistics?.total_members ?? "—"}
            label="Total Members"
            tone="purple"
          />
          <StatCard
            Icon={ClipboardList}
            value={statistics?.pending_requests ?? "—"}
            label="Pending Requests"
            tone="amber"
          />
          <StatCard
            Icon={CalendarDays}
            value={statistics?.active_loans ?? "—"}
            label="Active Loans"
            tone="green"
          />
          <StatCard
            Icon={CreditCard}
            value={statistics ? peso(statistics.total_fines) : "—"}
            label="Total Fines"
            tone="red"
          />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Loan Rules</h2>
        <p className="mb-6 text-sm text-slate-600">
          Configure how long books can be borrowed and the fine for overdue
          returns.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Loan Period (days)
              </label>
              <input
                type="number"
                name="loan_days"
                value={settings.loan_days}
                min="1"
                step="1"
                onChange={(e) =>
                  setSettings((current) => ({
                    ...current,
                    loan_days:
                      e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Fine Per Day (₱)
              </label>
              <input
                type="number"
                name="fine_per_day"
                value={settings.fine_per_day}
                min="0"
                step="1"
                onChange={(e) =>
                  setSettings((current) => ({
                    ...current,
                    fine_per_day:
                      e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Changes apply to new borrow approvals. Existing loans keep their
            original due date.
          </p>

          <button
            type="submit"
            disabled={loading || saving || !statistics}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:opacity-60"
          >
            <Save className="h-5 w-5" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </section>
    </div>
  );
}
