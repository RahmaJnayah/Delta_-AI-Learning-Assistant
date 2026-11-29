import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, Send, AlertCircle, ArrowLeft } from "lucide-react";

import quizService from "../../services/quizService";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import ProgressBar from "../../components/common/ProgressBar";

const difficultyStyles = {
  easy: "bg-leaf-50 text-leaf-700",
  medium: "bg-marker-soft text-ink-800",
  hard: "bg-rose-50 text-rose-ink",
};

const QuizTakePage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({}); // questionIndex -> optionIndex
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    quizService
      .getQuizById(quizId)
      .then((res) => mounted && setQuiz(res?.data ?? null))
      .catch((error) => mounted && toast.error(error.message || "Couldn't load the quiz."))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [quizId]);

  const total = quiz?.questions?.length || 0;
  const answered = Object.keys(answers).length;

  const select = useCallback(
    (optionIndex) => {
      if (submitting) return;
      setAnswers((a) => ({ ...a, [current]: optionIndex }));
    },
    [current, submitting]
  );

  // Keyboard: A-D / 1-4 to answer, arrows to navigate
  useEffect(() => {
    const onKey = (e) => {
      if (!quiz || confirmOpen) return;
      const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
      const k = e.key.toLowerCase();
      if (k in map && quiz.questions[current]?.options?.[map[k]] !== undefined) select(map[k]);
      if (e.key === "ArrowRight") setCurrent((c) => Math.min(c + 1, total - 1));
      if (e.key === "ArrowLeft") setCurrent((c) => Math.max(c - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quiz, current, total, select, confirmOpen]);

  const submit = async () => {
    const payload = Object.entries(answers).map(([qi, oi]) => ({
      questionIndex: Number(qi),
      selectedAnswer: quiz.questions[Number(qi)].options[oi],
    }));

    try {
      setSubmitting(true);
      await quizService.submitQuiz(quizId, payload);
      toast.success("Quiz submitted.");
      navigate(`/quizzes/${quizId}/results`, { replace: true });
    } catch (error) {
      toast.error(error.message || "Couldn't submit the quiz.");
      setSubmitting(false);
    }
  };

  const requestSubmit = () => (answered < total ? setConfirmOpen(true) : submit());

  if (loading) return <Spinner label="Loading quiz…" />;

  if (!quiz || !total) {
    return <EmptyState icon={AlertCircle} title="Quiz not found" description="It may have been deleted, or it has no questions." buttonText="All quizzes" onActionClick={() => navigate("/quizzes")} />;
  }

  // Already taken → show the results instead
  if (quiz.completedAt) return <Navigate to={`/quizzes/${quizId}/results`} replace />;

  const q = quiz.questions[current];
  const isLast = current === total - 1;
  const docId = quiz.documentId?._id || quiz.documentId;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to={docId ? `/documents/${docId}?tab=quizzes` : "/quizzes"} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-900">
        <ArrowLeft size={15} />
        {quiz.documentId?.title || "Quizzes"}
      </Link>

      <div className="mb-5">
        <h1 className="text-2xl font-bold">{quiz.title}</h1>
        <div className="mt-4 flex items-center gap-4">
          <ProgressBar value={(answered / total) * 100} />
          <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-600">{answered}/{total} answered</span>
        </div>
      </div>

      {/* Question navigator */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {quiz.questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Question ${i + 1}`}
            className={`h-9 w-9 rounded-lg text-sm font-semibold tabular-nums transition-colors ${
              i === current
                ? "bg-ink-900 text-white"
                : answers[i] !== undefined
                  ? "bg-pen-100 text-pen-800"
                  : "border border-ink-200 bg-white text-ink-500 hover:border-ink-300"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <section key={current} className="panel animate-flip-in p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-ink-400">Question {current + 1} of {total}</span>
          {q.difficulty && <span className={`chip capitalize ${difficultyStyles[q.difficulty]}`}>{q.difficulty}</span>}
        </div>

        <h2 className="text-xl font-bold leading-snug sm:text-[22px]">{q.question}</h2>

        <div className="mt-7 space-y-2.5" role="radiogroup">
          {q.options.map((option, i) => {
            const selected = answers[current] === i;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => select(i)}
                className={`flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors ${
                  selected ? "border-pen-500 bg-pen-50" : "border-ink-100 bg-white hover:border-ink-200 hover:bg-ink-50/40"
                }`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${selected ? "bg-pen-600 text-white" : "bg-ink-50 text-ink-500"}`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className={`text-[15px] font-medium ${selected ? "text-ink-900" : "text-ink-700"}`}>{option}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button onClick={() => setCurrent((c) => c - 1)} disabled={current === 0} className="btn-secondary">
          <ChevronLeft size={16} />
          Previous
        </button>
        <p className="hidden text-xs text-ink-400 sm:block">Press A–D to answer, ← → to move</p>
        {isLast ? (
          <button onClick={requestSubmit} disabled={submitting} className="btn-primary">
            <Send size={15} />
            {submitting ? "Submitting…" : "Submit quiz"}
          </button>
        ) : (
          <button onClick={() => setCurrent((c) => c + 1)} className="btn-ink">
            Next
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      {!isLast && answered === total && (
        <div className="mt-4 text-center">
          <button onClick={submit} disabled={submitting} className="btn-primary">
            <Send size={15} />
            All answered, submit now
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => { setConfirmOpen(false); submit(); }}
        title="Submit with unanswered questions?"
        message={`${total - answered} question(s) have no answer and will count as wrong.`}
        confirmText="Submit anyway"
      />
    </div>
  );
};

export default QuizTakePage;
