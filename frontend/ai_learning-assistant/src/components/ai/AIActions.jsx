import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { BookOpen, Lightbulb, Loader2, Copy, Check, X } from "lucide-react";
import toast from "react-hot-toast";

import aiService from "../../services/aiService";
import MarkdownRenderer from "../common/MarkdownRenderer";

const AIActions = () => {
  const { id: documentId } = useParams();

  const [loadingAction, setLoadingAction] = useState(null);
  const [results, setResults] = useState([]); // newest first
  const [concept, setConcept] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const pushResult = (kind, title, content) =>
    setResults((prev) => [{ kind, title, content, at: new Date() }, ...prev]);

  const handleSummary = async (refresh = false) => {
    setLoadingAction("summary");
    try {
      const response = await aiService.generateSummary(documentId, refresh);
      const summary = response?.data?.summary;
      if (!summary) throw new Error("The AI returned an empty summary.");
      setResults((prev) => prev.filter((r) => r.kind !== "summary"));
      pushResult("summary", response?.cached ? "Document summary (saved)" : "Document summary", summary);
    } catch (error) {
      toast.error(error.message || "Couldn't generate the summary.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleExplain = async (e) => {
    e.preventDefault();
    const value = concept.trim();
    if (!value) return;
    setLoadingAction("explain");
    try {
      const response = await aiService.explainConcept(documentId, value);
      const explanation = response?.data?.explanation;
      if (!explanation) throw new Error("The AI returned an empty explanation.");
      pushResult("concept", value, explanation);
      setConcept("");
    } catch (error) {
      toast.error(error.message || "Couldn't explain this concept.");
    } finally {
      setLoadingAction(null);
    }
  };

  const busy = loadingAction !== null;

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <div className="space-y-4">
        <div className="panel p-6">
          <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-pen-50 text-pen-600">
            <BookOpen size={19} />
          </span>
          <h3 className="text-base font-bold">Summarise the whole document</h3>
          <p className="mt-1 text-sm text-ink-400">A structured overview of the main ideas. Saved after the first time, so it opens instantly.</p>
          <button type="button" onClick={() => handleSummary(false)} disabled={busy} className="btn-primary mt-5 w-full">
            {loadingAction === "summary" ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}
            {loadingAction === "summary" ? "Summarising…" : "Generate summary"}
          </button>
        </div>

        <div className="panel p-6">
          <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-marker-soft text-ink-800">
            <Lightbulb size={19} />
          </span>
          <h3 className="text-base font-bold">Explain a concept</h3>
          <p className="mt-1 text-sm text-ink-400">Type a term from the document and get a simple explanation with an example.</p>
          <form onSubmit={handleExplain} className="mt-5 space-y-3">
            <input value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="e.g. React hooks" className="field" disabled={busy} />
            <button type="submit" disabled={!concept.trim() || busy} className="btn-ink w-full">
              {loadingAction === "explain" ? <Loader2 size={16} className="animate-spin" /> : <Lightbulb size={16} />}
              {loadingAction === "explain" ? "Explaining…" : "Explain"}
            </button>
          </form>
        </div>
      </div>

      <div className="space-y-4">
        {busy && (
          <div className="panel p-6">
            <div className="space-y-2.5">
              <div className="h-4 w-1/3 animate-pulse rounded bg-ink-100" />
              <div className="h-3 w-full animate-pulse rounded bg-ink-50" />
              <div className="h-3 w-11/12 animate-pulse rounded bg-ink-50" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-ink-50" />
            </div>
          </div>
        )}

        {results.length === 0 && !busy ? (
          <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-[20px] border border-dashed border-ink-200 p-8 text-center">
            <p className="font-display text-lg font-bold text-ink-800">Results appear here</p>
            <p className="mt-1 max-w-sm text-sm text-ink-400">Generate a summary or explain a concept. You can keep several results open and copy them into your notes.</p>
          </div>
        ) : (
          results.map((r, i) => (
            <article key={r.at.getTime()} className="panel animate-flip-in p-6">
              <header className="mb-4 flex items-start justify-between gap-3 border-b border-ink-100 pb-4">
                <div>
                  <span className={`chip mb-2 ${r.kind === "summary" ? "bg-pen-50 text-pen-700" : "bg-marker-soft text-ink-800"}`}>
                    {r.kind === "summary" ? "Summary" : "Concept"}
                  </span>
                  <h3 className="text-lg font-bold">{r.title}</h3>
                </div>
                <div className="flex gap-1">
                  {r.kind === "summary" && (
                    <button className="btn-ghost !px-2.5 !py-1.5 text-xs" disabled={busy} onClick={() => handleSummary(true)} title="Generate a new summary">
                      Regenerate
                    </button>
                  )}
                  <button
                    className="btn-icon"
                    aria-label="Copy"
                    onClick={() => {
                      navigator.clipboard?.writeText(r.content);
                      setCopiedIndex(i);
                      setTimeout(() => setCopiedIndex(null), 1500);
                    }}
                  >
                    {copiedIndex === i ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                  <button className="btn-icon" aria-label="Dismiss" onClick={() => setResults((prev) => prev.filter((_, j) => j !== i))}>
                    <X size={16} />
                  </button>
                </div>
              </header>
              <MarkdownRenderer content={r.content} />
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export default AIActions;
