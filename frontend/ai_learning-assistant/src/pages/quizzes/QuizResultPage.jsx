import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, CheckCircle2, XCircle, MinusCircle, RotateCcw, Lightbulb, AlertCircle } from "lucide-react";

import quizService from "../../services/quizService";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import { formatDate } from "../../utils/format";

const verdict = (pct) => {
  if (pct >= 90) return ["Outstanding", "You've mastered this material."];
  if (pct >= 75) return ["Great job", "You understand most of the concepts. Review the few you missed."];
  if (pct >= 50) return ["Getting there", "Read the explanations below, then retake the quiz."];
  return ["Keep practicing", "Go back to the document, review the flashcards and try again."];
};

const FILTERS = [
  ["all", "All"],
  ["wrong", "Mistakes"],
  ["right", "Correct"],
];

const QuizResultPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [retaking, setRetaking] = useState(false);

  useEffect(() => {
    quizService
      .getQuizResults(quizId)
      .then((res) => setResults(res?.data ?? null))
      .catch((error) => toast.error(error.message || "Couldn't load the results."))
      .finally(() => setLoading(false));
  }, [quizId]);

  const retake = async () => {
    try {
      setRetaking(true);
      const fresh = await quizService.retakeQuiz(quizId);
      navigate(`/quizzes/${fresh._id}`);
    } catch (error) {
      toast.error(error.message || "Couldn't start a new attempt.");
      setRetaking(false);
    }
  };

  if (loading) return <Spinner label="Checking your answers…" />;

  if (!results?.results) {
    return <EmptyState icon={AlertCircle} title="Results not available" description="Finish the quiz first to see your results." buttonText="All quizzes" onActionClick={() => navigate("/quizzes")} />;
  }

  const items = results.results;
  const total = results.totalQuestions || items.length;
  const correct = results.correctAnswers ?? items.filter((i) => i.isCorrect).length;
  const unanswered = items.filter((i) => !i.selectedAnswer).length;
  const wrong = total - correct - unanswered;
  const pct = results.percentage ?? Math.round((correct / total) * 100);
  const [title, message] = verdict(pct);
  const docId = results.document?._id || results.document;

  const visible = items.filter((i) => (filter === "all" ? true : filter === "right" ? i.isCorrect : !i.isCorrect));

  // Breakdown by difficulty
  const byDifficulty = ["easy", "medium", "hard"]
    .map((d) => {
      const list = items.filter((i) => (i.difficulty || "medium") === d);
      return { d, total: list.length, ok: list.filter((i) => i.isCorrect).length };
    })
    .filter((x) => x.total);

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={docId ? `/documents/${docId}?tab=quizzes` : "/quizzes"} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-900">
        <ArrowLeft size={15} />
        {results.document?.title || "Quizzes"}
      </Link>

      {/* Score summary */}
      <section className="panel overflow-hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
          <div className="relative mx-auto h-36 w-36">
            <svg viewBox="0 0 36 36" className="h-36 w-36 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e4e8f2" strokeWidth="2.6" />
              <circle cx="18" cy="18" r="15.5" fill="none" stroke={pct >= 75 ? "#129c8a" : pct >= 50 ? "#ffd84d" : "#d9475b"} strokeWidth="2.6" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-4xl font-bold tabular-nums">{pct}%</span>
              <span className="text-xs text-ink-400">{correct}/{total} correct</span>
            </div>
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-[28px] font-bold">{title}</h1>
            <p className="mt-1 text-ink-500">{message}</p>
            <p className="mt-1 text-xs text-ink-400">{results.title}, completed {formatDate(results.completedAt)}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button onClick={retake} disabled={retaking} className="btn-primary">
                <RotateCcw size={15} />
                {retaking ? "Preparing…" : "Retake quiz"}
              </button>
              {docId && <Link to={`/documents/${docId}?tab=flashcards`} className="btn-secondary">Review with flashcards</Link>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-ink-100 border-t border-ink-100 bg-paper/60">
          {[
            ["Correct", correct, "text-leaf-600"],
            ["Wrong", wrong, "text-rose-ink"],
            ["Skipped", unanswered, "text-ink-400"],
          ].map(([label, v, cls]) => (
            <div key={label} className="px-4 py-4 text-center">
              <p className={`font-display text-2xl font-bold tabular-nums ${cls}`}>{v}</p>
              <p className="text-xs text-ink-400">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {byDifficulty.length > 1 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {byDifficulty.map(({ d, total: t, ok }) => (
            <div key={d} className="tile px-4 py-3">
              <p className="text-xs font-semibold text-ink-400">{d.charAt(0).toUpperCase() + d.slice(1)} questions</p>
              <p className="mt-0.5 font-display text-lg font-bold">{ok}/{t} <span className="text-sm font-medium text-ink-400">correct</span></p>
            </div>
          ))}
        </div>
      )}

      {/* Review */}
      <div className="mb-4 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">Answer review</h2>
        <div className="inline-flex gap-1 rounded-xl border border-ink-100 bg-white p-1">
          {FILTERS.map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <ol className="space-y-3">
        {visible.map((item) => {
          const Icon = item.isCorrect ? CheckCircle2 : item.selectedAnswer ? XCircle : MinusCircle;
          const iconCls = item.isCorrect ? "text-leaf-500" : item.selectedAnswer ? "text-rose-ink" : "text-ink-300";
          return (
            <li key={item.questionIndex} className="panel p-5 sm:p-6">
              <div className="flex gap-3">
                <Icon size={22} className={`mt-0.5 shrink-0 ${iconCls}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink-400">Question {item.questionIndex + 1}</p>
                  <h3 className="mt-1 text-[16px] font-bold leading-snug">{item.question}</h3>

                  <ul className="mt-4 space-y-2">
                    {item.options.map((opt, i) => {
                      const isCorrect = opt === item.correctAnswer;
                      const isChosen = opt === item.selectedAnswer;
                      return (
                        <li
                          key={i}
                          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
                            isCorrect
                              ? "border-leaf-500/40 bg-leaf-50 font-semibold text-leaf-700"
                              : isChosen
                                ? "border-rose-200 bg-rose-50 text-rose-ink line-through decoration-1"
                                : "border-ink-100 text-ink-500"
                          }`}
                        >
                          <span className="w-4 shrink-0 font-bold">{String.fromCharCode(65 + i)}</span>
                          <span className="flex-1">{opt}</span>
                          {isChosen && <span className="text-[11px] font-semibold no-underline">Your answer</span>}
                        </li>
                      );
                    })}
                  </ul>

                  {item.explanation && (
                    <div className="mt-4 flex gap-2.5 rounded-xl bg-marker-soft/70 px-4 py-3 text-sm text-ink-700">
                      <Lightbulb size={16} className="mt-0.5 shrink-0 text-ink-800" />
                      <p>{item.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default QuizResultPage;
