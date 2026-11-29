import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Users, Search, ShieldCheck, ShieldOff, Ban, CheckCircle2, Trash2, ChevronLeft, ChevronRight } from "lucide-react";

import adminService from "../../services/adminService";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { formatBytes, formatDate, initials, timeAgo } from "../../utils/format";

const AdminUsersPage = () => {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminService.getUsers({ search: query, role, status, page, limit: 10 });
      setUsers(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      toast.error(error.message || "Couldn't load users.");
    } finally {
      setLoading(false);
    }
  }, [query, role, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (u, changes, message) => {
    try {
      setBusyId(u._id);
      const res = await adminService.updateUser(u._id, changes);
      setUsers((prev) => prev.map((x) => (x._id === u._id ? { ...x, ...res.data } : x)));
      toast.success(message);
    } catch (error) {
      toast.error(error.message || "Couldn't update the user.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await adminService.deleteUser(toDelete._id);
      toast.success("User deleted.");
      setToDelete(null);
      load();
    } catch (error) {
      toast.error(error.message || "Couldn't delete the user.");
    } finally {
      setDeleting(false);
    }
  };

  const myId = me?._id || me?.id;

  return (
    <div>
      <PageHeader title="Users" subtitle={`${pagination.total} accounts on the platform`} icon={Users} />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email" className="field !pl-10" />
        </div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="field lg:!w-40" aria-label="Role">
          <option value="">All roles</option>
          <option value="user">Students</option>
          <option value="admin">Admins</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="field lg:!w-40" aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-ink-100 bg-paper/60 text-left text-xs text-ink-400">
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-3 py-3 font-semibold">Role</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 text-right font-semibold">Docs</th>
                <th className="px-3 py-3 text-right font-semibold">Quizzes</th>
                <th className="px-3 py-3 text-right font-semibold">Storage</th>
                <th className="px-3 py-3 font-semibold">Last sign-in</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading ? (
                <tr><td colSpan={8}><Spinner /></td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-ink-400">No users match these filters.</td></tr>
              ) : (
                users.map((u) => {
                  const isMe = u._id === myId;
                  const busy = busyId === u._id;
                  return (
                    <tr key={u._id} className={`hover:bg-paper/50 ${busy ? "opacity-60" : ""}`}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ink-900 text-xs font-bold text-marker">
                            {u.profileImage ? <img src={u.profileImage} alt="" className="h-full w-full object-cover" /> : initials(u.username)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-900">{u.username} {isMe && <span className="text-xs font-normal text-ink-400">(you)</span>}</p>
                            <p className="truncate text-xs text-ink-400">{u.email}, joined {formatDate(u.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`chip ${u.role === "admin" ? "bg-ink-900 text-marker" : "bg-pen-50 text-pen-700"}`}>{u.role === "admin" ? "Admin" : "Student"}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`chip ${u.isActive ? "bg-leaf-50 text-leaf-700" : "bg-rose-50 text-rose-ink"}`}>{u.isActive ? "Active" : "Suspended"}</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{u.stats?.documents ?? 0}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{u.stats?.quizzes ?? 0}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-500">{formatBytes(u.stats?.storageBytes)}</td>
                      <td className="px-3 py-3 text-ink-500">{u.lastLogin ? timeAgo(u.lastLogin) : "Never"}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            className="btn-icon"
                            disabled={isMe || busy}
                            title={u.role === "admin" ? "Remove admin rights" : "Make admin"}
                            onClick={() => update(u, { role: u.role === "admin" ? "user" : "admin" }, u.role === "admin" ? "Admin rights removed." : "User promoted to admin.")}
                          >
                            {u.role === "admin" ? <ShieldOff size={16} /> : <ShieldCheck size={16} />}
                          </button>
                          <button
                            className="btn-icon"
                            disabled={isMe || busy}
                            title={u.isActive ? "Suspend account" : "Reactivate account"}
                            onClick={() => update(u, { isActive: !u.isActive }, u.isActive ? "Account suspended." : "Account reactivated.")}
                          >
                            {u.isActive ? <Ban size={16} /> : <CheckCircle2 size={16} />}
                          </button>
                          <button className="btn-icon hover:!text-rose-ink" disabled={isMe || busy} title="Delete user" onClick={() => setToDelete(u)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3 text-sm text-ink-500">
          <span>Page {pagination.page} of {pagination.pages}</span>
          <div className="flex gap-1">
            <button className="btn-secondary !px-2.5 !py-1.5" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
            <button className="btn-secondary !px-2.5 !py-1.5" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete ${toDelete?.username}?`}
        message="The account and all its documents, flashcards, quizzes and chat history will be permanently deleted. This can't be undone."
        confirmText="Delete user"
      />
    </div>
  );
};

export default AdminUsersPage;
