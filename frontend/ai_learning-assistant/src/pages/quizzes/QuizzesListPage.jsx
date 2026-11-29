import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ClipboardCheck, Target, Trophy, ListTodo } from "lucide-react";

import quizService from "../../services/quizService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import StatCard from "../../components/common/StatCard";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import QuizCard from "../../components/quizzes/QuizCard";

const FILTERS = [
  ["all", "All"],
  ["todo", "To do"],
  ["done", "Completed"],
];

const QuizzesListPage = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    quizService
      .getAllQuizzes()
      .then(setQuizzes)
      .catch((error) => toast.error(error.message || "Couldn't load quizzes."))
      .finally(() => setLoading(false));
  }, []);

  const retake = async (quiz) => {
    try {
      const fresh = await quizService.retakeQuiz(quiz._id);
      navigate(`/quizzes/${fresh._id}`);
    } catch (error) {
      toast.error(error.message || "Couldn't start a new attempt.");
    }
  };

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await quizService.deleteQuiz(toDelete._id);
      setQuizzes((prev) => prev.filter((q) => q._id !== toDelete._id));
      toast.success("Quiz deleted.");
      setToDelete(null);
    } catch (error) {
      toast.error(error.message || "Couldn't delete the quiz.");
    } finally {
      setDeleting(false);
    }
  };

  const completed = quizzes.filter((q) => q.completedAt);
  const pcts = completed.map((q) => Math.round((q.score / (q.totalQuestions || 1)) * 100));
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
  const best = pcts.length ? Math.max(...pcts) : 0;

  const visible = quizzes.filter((q) => (filter === "all" ? true : filter === "done" ? q.completedAt : !q.completedAt));

  return (
    <div>
      <PageHeader title="Quizzes" subtitle="All quizzes generated from your documents. Retake any of them to track your progress." />

      {loading ? (
        <Spinner label="Loading quizzes…" />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No quizzes yet"
          description="Open a document and use the Quizzes tab to generate one."
          buttonText="Go to documents"
          onActionClick={() => navigate("/documents")}
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Quizzes" value={quizzes.length} icon={ClipboardCheck} tone="ink" />
            <StatCard label="To do" value={quizzes.length - completed.length} icon={ListTodo} tone="pen" />
            <StatCard label="Average score" value={`${avg}%`} icon={Target} tone="marker" highlight />
            <StatCard label="Best score" value={`${best}%`} icon={Trophy} tone="leaf" />
          </div>

          <div className="mb-5 inline-flex gap-1 rounded-xl border border-ink-100 bg-white p-1">
            {FILTERS.map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"}`}>
                {label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="Nothing in this list" compact />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((q) => (
                <QuizCard key={q._id} quiz={q} showDocument onStart={(id) => navigate(`/quizzes/${id}`)} onRetake={retake} onDelete={setToDelete} />
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={confirmDelete} loading={deleting} title="Delete this quiz?" message="Its results will be permanently deleted." />
    </div>
  );
};

export default QuizzesListPage;
