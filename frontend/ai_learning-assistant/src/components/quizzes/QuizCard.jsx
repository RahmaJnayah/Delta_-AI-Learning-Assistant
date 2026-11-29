import React from "react";
import { Link } from "react-router-dom";
import { Play, Trash2, BarChart3, RotateCcw } from "lucide-react";
import { formatDate } from "../../utils/format";

const scoreTone = (pct) =>
  pct >= 80 ? "text-leaf-600" : pct >= 50 ? "text-ink-800" : "text-rose-ink";

const QuizCard = ({ quiz, onDelete, onStart, onRetake, showDocument = false }) => {
  if (!quiz) return null;

  const total = quiz.totalQuestions || quiz.questions?.length || 0;
  const done = Boolean(quiz.completedAt);
  const pct = done && total ? Math.round((quiz.score / total) * 100) : null;

  return (
    <article className="tile group flex flex-col p-5 transition-colors hover:border-ink-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={`chip ${done ? "bg-leaf-50 text-leaf-700" : "bg-pen-50 text-pen-700"}`}>
            {done ? "Completed" : "Not started"}
          </span>
          <h3 className="mt-3 line-clamp-2 font-display text-[15px] font-bold leading-snug">
            {showDocument ? quiz.documentId?.title || quiz.title : quiz.title}
          </h3>
          <p className="mt-1 text-xs text-ink-400">
            {total} questions, {done ? `taken ${formatDate(quiz.completedAt)}` : `created ${formatDate(quiz.createdAt)}`}
          </p>
        </div>

        {/* Score ring */}
        {done && (
          <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e4e8f2" strokeWidth="3.5" />
              <circle
                cx="18" cy="18" r="15.5" fill="none"
                stroke={pct >= 80 ? "#129c8a" : pct >= 50 ? "#ffd84d" : "#d9475b"}
                strokeWidth="3.5" strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * 97.4} 97.4`}
              />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${scoreTone(pct)}`}>{pct}%</span>
          </div>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-5">
        {done ? (
          <>
            <Link to={`/quizzes/${quiz._id}/results`} className="btn-ink flex-1">
              <BarChart3 size={14} />
              Results
            </Link>
            {onRetake && (
              <button onClick={() => onRetake(quiz)} className="btn-secondary" aria-label="Retake quiz" title="Retake">
                <RotateCcw size={14} />
              </button>
            )}
          </>
        ) : (
          <button onClick={() => onStart?.(quiz._id)} disabled={!total} className="btn-primary flex-1">
            <Play size={14} />
            Start quiz
          </button>
        )}
        {onDelete && (
          <button onClick={() => onDelete(quiz)} className="btn-icon" aria-label="Delete quiz">
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </article>
  );
};

export default QuizCard;
