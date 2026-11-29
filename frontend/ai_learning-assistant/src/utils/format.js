// Shared formatting helpers

export const formatBytes = (bytes = 0) => {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 1 ? 1 : 0)} ${units[i]}`;
};

export const formatDate = (date, opts = {}) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...opts,
  });
};

export const timeAgo = (date) => {
  if (!date) return "";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return formatDate(date);
};

export const initials = (name = "") =>
  name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

// Resolve a stored PDF path into a URL the browser can load.
// Old documents were saved as "http://localhost:5000/uploads/...":
// anything containing /uploads/ is turned into a relative URL so it works
// behind the Vite proxy, Nginx (Docker) or a VITE_API_URL.
export const resolveFileUrl = (filePath) => {
  if (!filePath) return null;
  const idx = filePath.indexOf("/uploads/");
  const relative = idx >= 0 ? filePath.slice(idx) : `/${filePath.replace(/^\//, "")}`;
  const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
  return `${base}${relative}`;
};

// Human labels for activity log entries
export const ACTIVITY_LABELS = {
  login: "Signed in",
  register: "Joined the platform",
  document_upload: "Uploaded a document",
  document_view: "Opened a document",
  chat_message: "Asked the AI a question",
  summary_generated: "Generated a summary",
  concept_explained: "Explained a concept",
  flashcards_generated: "Generated flashcards",
  flashcard_reviewed: "Reviewed a flashcard",
  quiz_generated: "Generated a quiz",
  quiz_completed: "Completed a quiz",
};
