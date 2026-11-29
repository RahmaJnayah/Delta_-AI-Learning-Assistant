import React, { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Trash2, Copy, Check } from "lucide-react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";

import aiService from "../../services/aiService";
import Spinner from "../common/Spinner";
import MarkdownRenderer from "../common/MarkdownRenderer";
import ConfirmDialog from "../common/ConfirmDialog";

const SUGGESTIONS = [
  "Summarise this document in 5 bullet points",
  "What are the key concepts I should know?",
  "Give me 3 exam-style questions about it",
  "Explain the hardest part simply",
];

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-400 hover:text-ink-700"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
};

const ChatInterface = () => {
  const { id: documentId } = useParams();

  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [clearOpen, setClearOpen] = useState(false);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setInitialLoading(true);
        const response = await aiService.getChatHistory(documentId);
        const data = response?.data;
        setHistory(Array.isArray(data) ? data : data?.messages ?? []);
      } catch {
        toast.error("Couldn't load the conversation.");
      } finally {
        setInitialLoading(false);
      }
    };
    if (documentId) fetchHistory();
  }, [documentId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history, loading]);

  const send = async (text) => {
    const content = (text ?? message).trim();
    if (!content || loading) return;

    setHistory((prev) => [...prev, { role: "user", content, timestamp: new Date() }]);
    setMessage("");
    setLoading(true);

    // Empty assistant bubble that fills up as tokens stream in
    setHistory((prev) => [...prev, { role: "assistant", content: "", timestamp: new Date(), streaming: true }]);

    const patchLast = (patch) =>
      setHistory((prev) => {
        const next = [...prev];
        next[next.length - 1] = { ...next[next.length - 1], ...patch };
        return next;
      });

    try {
      await aiService.chatStream(documentId, content, (_token, full) => patchLast({ content: full }));
      patchLast({ streaming: false });
    } catch (error) {
      patchLast({
        content: `**Something went wrong:** ${error.message || "the AI didn't respond."} Try again in a moment.`,
        error: true,
        streaming: false,
      });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = async () => {
    try {
      await aiService.clearChatHistory(documentId);
      setHistory([]);
      setClearOpen(false);
      toast.success("Conversation cleared.");
    } catch (error) {
      toast.error(error.message || "Couldn't clear the conversation.");
    }
  };

  if (initialLoading) return <Spinner label="Loading conversation…" />;

  return (
    <div className="panel flex h-[72vh] min-h-[520px] flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b border-ink-100 px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950 text-marker">
          <Sparkles size={17} />
        </span>
        <div className="flex-1">
          <h2 className="text-[15px] font-bold">Ask your document</h2>
          <p className="text-xs text-ink-400">Answers are based on the content of this PDF</p>
        </div>
        {history.length > 0 && (
          <button onClick={() => setClearOpen(true)} className="btn-ghost !px-3 !py-1.5 text-xs">
            <Trash2 size={14} />
            Clear
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto bg-paper/60 px-5 py-6">
        {history.length === 0 ? (
          <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center text-center">
            <h3 className="text-lg font-bold">What would you like to understand?</h3>
            <p className="mt-1.5 text-sm text-ink-400">Ask anything about this document, or start with one of these.</p>
            <div className="mt-6 grid w-full gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-xl border border-ink-100 bg-white px-4 py-3 text-left text-sm font-medium text-ink-700 transition-colors hover:border-pen-300 hover:text-pen-700">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((msg, index) => {
            const isUser = msg.role === "user";
            if (msg.streaming && !msg.content) return null;
            return (
              <div key={msg._id || index} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? "rounded-br-md bg-ink-900 text-white"
                      : `rounded-bl-md border bg-white ${msg.error ? "border-rose-200" : "border-ink-100"}`
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <>
                      <MarkdownRenderer content={msg.content || ""} />
                      {msg.streaming && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-pen-500 align-middle" />}
                    </>
                  )}
                  <div className={`mt-1.5 flex items-center gap-3 text-[11px] ${isUser ? "text-ink-300" : "text-ink-400"}`}>
                    {msg.timestamp && new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    {!isUser && !msg.error && !msg.streaming && <CopyButton text={msg.content} />}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {loading && !history[history.length - 1]?.content && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-ink-100 bg-white px-4 py-3.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-pen-500" style={{ animationDelay: `${i * 140}ms` }} />
              ))}
              <span className="ml-2 text-xs text-ink-400">Thinking…</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-ink-100 bg-white p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-ink-200 bg-white p-2 transition focus-within:border-pen-500 focus-within:ring-4 focus-within:ring-pen-100">
          <textarea
            ref={inputRef}
            rows={1}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask a question about this document…"
            disabled={loading}
            className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-ink-300"
          />
          <button type="submit" disabled={!message.trim() || loading} className="btn-primary !h-10 !w-10 !p-0" aria-label="Send">
            <Send size={16} />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-ink-400">Enter to send, Shift + Enter for a new line. AI can make mistakes, so check important facts.</p>
      </form>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={clearHistory}
        title="Clear this conversation?"
        message="All messages about this document will be deleted."
        confirmText="Clear"
      />
    </div>
  );
};

export default ChatInterface;
