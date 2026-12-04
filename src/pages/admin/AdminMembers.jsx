import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { UserPlus, User, Mail, Lock } from "lucide-react";
import { authAPI, usersAPI } from "../../api";
import TableSkeleton from "../../components/common/TableSkeleton";
import ConfirmModal from "../../components/common/ConfirmModal";
import Pagination from "../../components/common/Pagination";
import InputField from "../../components/auth/InputField";
import { useModalA11y } from "../../hooks/useModalA11y";
import { useAuthStore, isSuperAdmin } from "../../store/useAuthStore";

const PAGE_SIZE = 8;

const emptyForm = {
  name: "",
  email: "",
  password: "",
};

export default function AdminMembers() {
  const currentUser = useAuthStore((state) => state.user);
  const currentUserIsSuperAdmin = isSuperAdmin(currentUser);
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim().toLowerCase();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [addMsg, setAddMsg] = useState({ type: "", text: "" });
  const dialogRef = useRef(null);

  const [pendingRole, setPendingRole] = useState(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [paging, setPaging] = useState({ key: "", page: 1 });

  const closeAdd = () => {
    if (saving) return;
    setShowAdd(false);
    setForm(emptyForm);
    setAddMsg({ type: "", text: "" });
  };

  useModalA11y({
    open: showAdd,
    onClose: closeAdd,
    containerRef: dialogRef,
  });

  const loadMembers = async () => {
    try {
      const result = await usersAPI.list();
      setMembers(result.data || []);
      setLoadError("");
    } catch (err) {
      setLoadError(
        err.response?.data?.message || "Failed to load members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const filteredMembers = useMemo(() => {
    if (!query) return members;

    return members.filter((member) =>
      `${member.name} ${member.email} ${member.role}`
        .toLowerCase()
        .includes(query)
    );
  }, [members, query]);

  const pageKey = query;
  const rawPage = paging.key === pageKey ? paging.page : 1;
  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const page = Math.min(rawPage, totalPages);

  const setPage = (nextPage) => {
    setPaging({ key: pageKey, page: nextPage });
  };

  const pageMembers = filteredMembers.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const openAdd = () => {
    setForm(emptyForm);
    setAddMsg({ type: "", text: "" });
    setShowAdd(true);
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddMsg({ type: "", text: "" });

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setAddMsg({ type: "error", text: "Please fill in all fields." });
      return;
    }

    if (form.password.length < 8) {
      setAddMsg({
        type: "error",
        text: "Password must be at least 8 characters.",
      });
      return;
    }

    setSaving(true);

    try {
      const result = await authAPI.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      if (result.data.ok) {
        setShowAdd(false);
        setForm(emptyForm);
        setAddMsg({ type: "", text: "" });
        setMsg({ type: "success", text: "Member added successfully." });
        await loadMembers();
      } else {
        setAddMsg({
          type: "error",
          text: result.data.message || "Failed to add member.",
        });
      }
    } catch (err) {
      setAddMsg({
        type: "error",
        text: err.response?.data?.message || "Failed to add member.",
      });
    } finally {
      setSaving(false);
    }
  };

  const requestRoleChange = (member) => {
    if (!currentUserIsSuperAdmin || isSuperAdmin(member)) return;
    setMsg({ type: "", text: "" });
    setPendingRole(member);
  };

  const confirmRoleChange = async () => {
    if (!pendingRole) return;

    const newRole = pendingRole.role === "admin" ? "member" : "admin";
    setRoleSaving(true);

    try {
      await usersAPI.updateRole(pendingRole.id, newRole);

      setMembers((current) =>
        current.map((member) =>
          member.id === pendingRole.id
            ? { ...member, role: newRole }
            : member
        )
      );

      setMsg({
        type: "success",
        text: `Role updated to ${newRole}.`,
      });
      setPendingRole(null);
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Failed to update role.",
      });
      setPendingRole(null);
    } finally {
      setRoleSaving(false);
    }
  };

  if (loading) {
    return <TableSkeleton showTitle showSubtitle columns={4} rows={6} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Manage Members
          </h1>
          <p className="text-slate-600">
            View members and manage account roles.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900"
        >
          <UserPlus className="h-5 w-5" />
          Add Member
        </button>
      </div>

      {msg.text && (
        <p
          role={msg.type === "error" ? "alert" : "status"}
          className={`rounded-lg px-3 py-2 text-sm ${
            msg.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => {
              setLoadError("");
              setLoading(true);
              loadMembers();
            }}
            className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white transition hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="rounded-l-lg px-3 py-2.5 font-medium">Name</th>
                <th className="px-3 py-2.5 font-medium">Email</th>
                <th className="px-3 py-2.5 font-medium">Role</th>
                <th className="rounded-r-lg px-3 py-2.5 text-right font-medium">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {pageMembers.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-10 text-center text-slate-500"
                  >
                    {query ? "No members match your search." : "No members found."}
                  </td>
                </tr>
              ) : (
                pageMembers.map((member) => {
                  const protectedUser = isSuperAdmin(member);

                  return (
                    <tr key={member.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">
                            {(member.name || "?").charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium text-slate-900">
                            {member.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-slate-700">
                        {member.email}
                      </td>

                      <td className="px-3 py-3 text-slate-700">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            protectedUser
                              ? "bg-emerald-100 text-emerald-700"
                              : member.role === "admin"
                                ? "bg-indigo-100 text-indigo-700"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {protectedUser ? "Super Admin" : member.role}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-right">
                        {protectedUser ? (
                          <button
                            type="button"
                            disabled
                            className="cursor-not-allowed rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500"
                            title="Super Admin account is protected"
                          >
                            Protected
                          </button>
                        ) : currentUserIsSuperAdmin ? (
                          <button
                            type="button"
                            onClick={() => requestRoleChange(member)}
                            className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900"
                          >
                            Make {member.role === "admin" ? "Member" : "Admin"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title="Only the Super Admin can change roles"
                            className="cursor-not-allowed rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500"
                          >
                            Restricted
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={filteredMembers.length}
          onChange={setPage}
        />
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
          onClick={closeAdd}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-member-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="add-member-title"
              className="mb-4 text-lg font-bold text-slate-900"
            >
              Add New Member
            </h2>

            {addMsg.text && (
              <p
                role="alert"
                className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {addMsg.text}
              </p>
            )}

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <InputField
                  Icon={User}
                  name="name"
                  placeholder="Full Name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                  autoFocus
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <InputField
                  Icon={Mail}
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Password (min 8 chars)
                </label>
                <InputField
                  Icon={Lock}
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      password: e.target.value,
                    }))
                  }
                  minLength={8}
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeAdd}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingRole)}
        title={pendingRole?.role === "admin" ? "Demote admin?" : "Promote member?"}
        message={
          pendingRole?.role === "admin"
            ? `Change ${pendingRole?.name}'s role from Admin to Member?`
            : `Promote ${pendingRole?.name} to Admin?`
        }
        confirmText={
          roleSaving
            ? "Updating..."
            : pendingRole?.role === "admin"
              ? "Make Member"
              : "Make Admin"
        }
        confirmDisabled={roleSaving}
        onConfirm={confirmRoleChange}
        onCancel={() => {
          if (!roleSaving) setPendingRole(null);
        }}
      />
    </div>
  );
}
