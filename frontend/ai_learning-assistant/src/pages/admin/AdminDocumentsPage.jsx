import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FolderOpen, Search, Trash2, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";

import adminService from "../../services/adminService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { formatBytes, formatDate, resolveFileUrl } from "../../utils/format";

const STATUS = {
  ready: "bg-leaf-50 text-leaf-700",
  processing: "bg-marker-soft text-ink-800",
  failed: "bg-rose-50 text-rose-ink",
};

const AdminDocumentsPage = () => {
  const [docs, setDocs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminService.getDocuments({ search: query, status, page, limit: 12 });
      setDocs(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      toast.error(error.message || "Couldn't load documents.");
    } finally {
      setLoading(false);
    }
  }, [query, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await adminService.deleteDocument(toDelete._id);
      toast.success("Document deleted.");
      setToDelete(null);
      load();
    } catch (error) {
      toast.error(error.message || "Couldn't delete the document.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader title="All documents" subtitle={`${pagination.total} documents uploaded by all users`} icon={FolderOpen} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title" className="field !pl-10" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="field sm:!w-44" aria-label="Status">
          <option value="">Any status</option>
          <option value="ready">Ready</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-ink-100 bg-paper/60 text-left text-xs text-ink-400">
                <th className="px-5 py-3 font-semibold">Document</th>
                <th className="px-3 py-3 font-semibold">Owner</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 text-right font-semibold">Size</th>
                <th className="px-3 py-3 font-semibold">Uploaded</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading ? (
                <tr><td colSpan={6}><Spinner /></td></tr>
              ) : docs.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-ink-400">No documents match these filters.</td></tr>
              ) : (
                docs.map((d) => (
                  <tr key={d._id} className="hover:bg-paper/50">
                    <td className="max-w-[320px] px-5 py-3">
                      <p className="truncate font-semibold text-ink-900">{d.title}</p>
                      <p className="truncate text-xs text-ink-400">{d.fileName}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{d.userId?.username || "Deleted user"}</p>
                      <p className="text-xs text-ink-400">{d.userId?.email}</p>
                    </td>
                    <td className="px-3 py-3"><span className={`chip capitalize ${STATUS[d.status]}`}>{d.status}</span></td>
                    <td className="px-3 py-3 text-right tabular-nums text-ink-500">{formatBytes(d.fileSize)}</td>
                    <td className="px-3 py-3 text-ink-500">{formatDate(d.createdAt)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <a href={resolveFileUrl(d.filePath)} target="_blank" rel="noopener noreferrer" className="btn-icon" title="Open PDF"><ExternalLink size={16} /></a>
                        <button className="btn-icon hover:!text-rose-ink" title="Delete document" onClick={() => setToDelete(d)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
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
        title="Delete this document?"
        message={`"${toDelete?.title}" by ${toDelete?.userId?.username || "this user"} will be deleted with its flashcards, quizzes and chat history.`}
      />
    </div>
  );
};

export default AdminDocumentsPage;
