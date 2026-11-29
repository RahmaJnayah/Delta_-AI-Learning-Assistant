import React, { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  MessageSquare,
  Sparkles,
  Layers,
  ClipboardCheck,
  Pencil,
  Loader2,
  AlertCircle,
} from "lucide-react";

import documentService from "../../services/documentService";
import Spinner from "../../components/common/Spinner";
import Tabs from "../../components/common/Tabs";
import Modal from "../../components/common/Modal";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import ChatInterface from "../../components/chat/ChatInterface";
import AIActions from "../../components/ai/AIActions";
import FlashcardManager from "../../components/flashcards/FlashcardManager";
import QuizManager from "../../components/quizzes/QuizManager";
import { formatBytes, formatDate, resolveFileUrl } from "../../utils/format";

const TAB_NAMES = ["content", "chat", "ai-actions", "flashcards", "quizzes"];

const DocumentDetailPage = () => {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const initialTab = TAB_NAMES.includes(params.get("tab")) ? params.get("tab") : "content";

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(initialTab);

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let timer;
    const fetchDoc = async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const data = await documentService.getDocumentById(id);
        setDoc(data);
        // Keep polling until processing finishes
        if (data?.status === "processing") timer = setTimeout(() => fetchDoc(true), 4000);
      } catch (error) {
        if (!silent) toast.error(error.message || "Couldn't load this document.");
      } finally {
        if (!silent) setLoading(false);
      }
    };
    if (id) fetchDoc();
    return () => clearTimeout(timer);
  }, [id]);

  const changeTab = (name) => {
    setActiveTab(name);
    setParams(name === "content" ? {} : { tab: name }, { replace: true });
  };

  const openEdit = () => {
    setForm({ title: doc.title || "", description: doc.description || "" });
    setEditOpen(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error("The title can't be empty.");
    try {
      setSaving(true);
      const updated = await documentService.updateDocument(id, {
        title: form.title.trim(),
        description: form.description.trim(),
      });
      setDoc((d) => ({ ...d, title: updated?.title ?? form.title, description: updated?.description ?? form.description }));
      toast.success("Document updated.");
      setEditOpen(false);
    } catch (error) {
      toast.error(error.message || "Couldn't save the changes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Opening document…" />;

  if (!doc) {
    return (
      <EmptyState
        icon={FileText}
        title="Document not found"
        description="It may have been deleted, or the link is wrong."
        buttonText="Back to documents"
        onActionClick={() => window.history.back()}
      />
    );
  }

  const pdfUrl = resolveFileUrl(doc.filePath);
  const notReady = doc.status !== "ready";

  const renderContent = () =>
    !pdfUrl ? (
      <EmptyState icon={FileText} title="The PDF file is missing" description="The original file couldn't be found on the server." />
    ) : (
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink-700">
            <FileText size={16} className="text-ink-400" />
            {doc.fileName}
          </span>
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-1.5 text-xs">
            <ExternalLink size={14} />
            Open in new tab
          </a>
        </div>
        <iframe src={pdfUrl} title={`PDF: ${doc.title}`} className="h-[78vh] min-h-[560px] w-full bg-ink-50" />
      </div>
    );

  const aiBlocked = (
    <div className="panel flex items-center gap-4 p-6">
      {doc.status === "failed" ? <AlertCircle className="text-rose-ink" /> : <Loader2 className="animate-spin text-pen-600" />}
      <div>
        <p className="font-semibold">{doc.status === "failed" ? "This PDF couldn't be read" : "We're still reading this PDF"}</p>
        <p className="text-sm text-ink-400">
          {doc.status === "failed"
            ? "It may be a scanned image without selectable text. Try another file."
            : "AI tools unlock automatically in a few seconds."}
        </p>
      </div>
    </div>
  );

  const tabs = [
    { name: "content", label: "Read", icon: FileText, content: renderContent() },
    { name: "chat", label: "AI chat", icon: MessageSquare, content: notReady ? aiBlocked : <ChatInterface /> },
    { name: "ai-actions", label: "Summary & concepts", icon: Sparkles, content: notReady ? aiBlocked : <AIActions /> },
    { name: "flashcards", label: "Flashcards", icon: Layers, content: notReady ? aiBlocked : <FlashcardManager documentId={id} /> },
    { name: "quizzes", label: "Quizzes", icon: ClipboardCheck, content: notReady ? aiBlocked : <QuizManager documentId={id} /> },
  ];

  return (
    <div>
      <Link to="/documents" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-900">
        <ArrowLeft size={15} />
        Documents
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight sm:text-[28px]">{doc.title}</h1>
          {doc.description && <p className="mt-1.5 max-w-3xl text-sm text-ink-500">{doc.description}</p>}
          <p className="mt-2 text-xs text-ink-400">
            Uploaded {formatDate(doc.uploadDate || doc.createdAt)}, {formatBytes(doc.fileSize)}
          </p>
        </div>
        <Button variant="secondary" icon={Pencil} onClick={openEdit} className="shrink-0">Edit details</Button>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={changeTab} />

      <Modal
        open={editOpen}
        onClose={() => !saving && setEditOpen(false)}
        title="Edit document details"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="edit-doc" loading={saving}>Save changes</Button>
          </>
        }
      >
        <form id="edit-doc" onSubmit={saveEdit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="edit-title">Title</label>
            <input id="edit-title" className="field" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-desc">Description</label>
            <textarea id="edit-desc" rows={3} className="field resize-none" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DocumentDetailPage;
