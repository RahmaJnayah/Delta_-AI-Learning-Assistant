import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FileText,
  Search,
  Trash2,
  Upload,
  Layers,
  ClipboardCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileUp,
  X,
} from "lucide-react";

import documentService from "../../services/documentService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import Button from "../../components/common/Button";
import { formatBytes, formatDate } from "../../utils/format";

const MAX_SIZE = 10 * 1024 * 1024;

const STATUS = {
  ready: { label: "Ready", cls: "bg-leaf-50 text-leaf-700", icon: CheckCircle2 },
  processing: { label: "Processing", cls: "bg-marker-soft text-ink-800", icon: Loader2, spin: true },
  failed: { label: "Failed", cls: "bg-rose-50 text-rose-ink", icon: AlertCircle },
};

const FILTERS = [
  ["all", "All"],
  ["ready", "Ready"],
  ["processing", "Processing"],
  ["failed", "Failed"],
];

const DocumentListPage = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDocuments = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const list = await documentService.getDocuments();
      setDocuments(Array.isArray(list) ? list : []);
    } catch (error) {
      if (!silent) toast.error(error.message || "Couldn't load your documents.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Poll while some PDFs are still being processed
  const hasProcessing = documents.some((d) => d.status === "processing");
  useEffect(() => {
    if (!hasProcessing) return undefined;
    const t = setInterval(() => fetchDocuments(true), 4000);
    return () => clearInterval(t);
  }, [hasProcessing, fetchDocuments]);

  const pickFile = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf") return toast.error("Only PDF files can be uploaded.");
    if (f.size > MAX_SIZE) return toast.error("This file is larger than 10 MB.");
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
  };

  const resetUpload = () => {
    setFile(null);
    setTitle("");
    setDescription("");
    setUploadOpen(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Choose a PDF first.");
    if (!title.trim() || !description.trim()) return toast.error("Add a title and a short description.");

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      await documentService.uploadDocument(formData);
      toast.success("Uploaded. We're reading your PDF now.");
      resetUpload();
      fetchDocuments(true);
    } catch (error) {
      toast.error(error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await documentService.deleteDocument(toDelete._id);
      setDocuments((prev) => prev.filter((d) => d._id !== toDelete._id));
      toast.success("Document deleted.");
      setToDelete(null);
    } catch (error) {
      toast.error(error.message || "Couldn't delete the document.");
    } finally {
      setDeleting(false);
    }
  };

  const visible = documents.filter((d) => {
    const matches = (d.title || d.fileName || "").toLowerCase().includes(search.toLowerCase());
    return matches && (filter === "all" || d.status === filter);
  });

  const totalSize = documents.reduce((s, d) => s + (d.fileSize || 0), 0);

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle={`${documents.length} ${documents.length === 1 ? "document" : "documents"}, ${formatBytes(totalSize)} in your library`}
      >
        <Button icon={Upload} onClick={() => setUploadOpen(true)}>Upload PDF</Button>
      </PageHeader>

      {/* Toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl border border-ink-100 bg-white p-1">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                filter === key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title" className="field !pl-10" />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading documents…" />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileUp}
          title="Your library is empty"
          description="Upload a PDF to chat with it, summarise it and generate flashcards and quizzes."
          buttonText="Upload your first PDF"
          onActionClick={() => setUploadOpen(true)}
        />
      ) : visible.length === 0 ? (
        <EmptyState icon={Search} title="No matching documents" description="Try another title or clear the filter." compact />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((doc) => {
            const status = STATUS[doc.status] || STATUS.ready;
            const StatusIcon = status.icon;
            return (
              <article key={doc._id} className="tile group flex flex-col p-5 transition-colors hover:border-ink-200">
                <div className="flex items-start gap-3.5">
                  {/* Page glyph */}
                  <div className="relative flex h-14 w-11 shrink-0 flex-col justify-end gap-1 rounded-md border border-ink-100 bg-paper p-1.5">
                    <span className="absolute right-0 top-0 h-3 w-3 rounded-bl-md border-b border-l border-ink-100 bg-white" />
                    <span className="h-1 w-full rounded bg-ink-200" />
                    <span className="h-1 w-3/4 rounded bg-marker" />
                    <span className="h-1 w-full rounded bg-ink-200" />
                    <span className="text-center text-[8px] font-bold text-rose-ink">PDF</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/documents/${doc._id}`} className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink-900 hover:text-pen-700">
                      {doc.title || doc.fileName}
                    </Link>
                    <p className="mt-1 text-xs text-ink-400">
                      {formatDate(doc.uploadDate || doc.createdAt)}, {formatBytes(doc.fileSize)}
                    </p>
                  </div>
                  <button onClick={() => setToDelete(doc)} className="btn-icon -mr-1 -mt-1 opacity-60 group-hover:opacity-100" aria-label="Delete document">
                    <Trash2 size={16} />
                  </button>
                </div>

                {doc.description && <p className="mt-3 line-clamp-2 text-sm text-ink-500">{doc.description}</p>}

                <div className="mb-5 mt-4 flex flex-wrap items-center gap-2">
                  <span className={`chip ${status.cls}`}>
                    <StatusIcon size={13} className={status.spin ? "animate-spin" : ""} />
                    {status.label}
                  </span>
                  <span className="chip bg-ink-50 text-ink-600"><Layers size={13} /> {doc.flashcardCount || 0} {doc.flashcardCount === 1 ? "set" : "sets"}</span>
                  <span className="chip bg-ink-50 text-ink-600"><ClipboardCheck size={13} /> {doc.quizCount || 0} {doc.quizCount === 1 ? "quiz" : "quizzes"}</span>
                </div>

                <Link to={`/documents/${doc._id}`} className="btn-secondary mt-auto w-full">
                  <FileText size={15} />
                  Open & study
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload modal */}
      <Modal
        open={uploadOpen}
        onClose={() => !uploading && resetUpload()}
        title="Upload a PDF"
        subtitle="Text-based PDFs up to 10 MB. Scanned images can't be read."
        footer={
          <>
            <Button variant="secondary" onClick={resetUpload} disabled={uploading}>Cancel</Button>
            <Button type="submit" form="upload-form" loading={uploading} disabled={!file}>
              {uploading ? "Uploading…" : "Upload"}
            </Button>
          </>
        }
      >
        <form id="upload-form" onSubmit={handleUpload} className="space-y-4">
          {!file ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
              className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                dragging ? "border-pen-500 bg-pen-50" : "border-ink-200 bg-paper hover:border-ink-300"
              }`}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-pen-600 shadow-sm">
                <FileUp size={22} />
              </span>
              <span className="text-sm font-semibold text-ink-800">Drop your PDF here, or click to browse</span>
              <span className="mt-1 text-xs text-ink-400">Maximum 10 MB</span>
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-paper px-4 py-3">
              <FileText size={20} className="text-pen-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{file.name}</p>
                <p className="text-xs text-ink-400">{formatBytes(file.size)}</p>
              </div>
              <button type="button" className="btn-icon" onClick={() => setFile(null)} aria-label="Remove file">
                <X size={16} />
              </button>
            </div>
          )}
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pickFile(e.target.files?.[0])} />

          <div>
            <label className="field-label" htmlFor="doc-title">Title</label>
            <input id="doc-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. React study guide" />
          </div>
          <div>
            <label className="field-label" htmlFor="doc-desc">Description</label>
            <textarea id="doc-desc" rows={3} className="field resize-none" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this document about?" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this document?"
        message={`"${toDelete?.title}" and its flashcards, quizzes and chat history will be permanently deleted.`}
      />
    </div>
  );
};

export default DocumentListPage;
