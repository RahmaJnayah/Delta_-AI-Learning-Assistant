import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Sparkles, ClipboardCheck } from "lucide-react";

import quizService from "../../services/quizService";
import aiService from "../../services/aiService";
import Spinner from "../common/Spinner";
import EmptyState from "../common/EmptyState";
import ConfirmDialog from "../common/ConfirmDialog";
import Button from "../common/Button";
import AIProgress from "../common/AIProgress";
import QuizCard from "./QuizCard";

const QuizManager = ({ documentId, onStartQuiz }) => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [numQuestions, setNumQuestions] = useState(5);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchQuizzes = useCallback(async () => {
    try {
      setLoading(true);
      const response = await quizService.getQuizzesForDocument(documentId);
      setQuizzes(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      toast.error(error.message || "Couldn't load quizzes.");
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (documentId) fetchQuizzes();
  }, [documentId, fetchQuizzes]);

  const start = (quizId) => (onStartQuiz ? onStartQuiz(quizId) : navigate(`/quizzes/${quizId}`));

  const generate = async () => {
    try {
      setGenerating(true);
      const response = await aiService.generateQuiz(documentId, { numQuestions });
      toast.success("Quiz ready. Good luck!");
      const id = response?.data?._id;
      if (id) navigate(`/quizzes/${id}`);
      else fetchQuizzes();
    } catch (error) {
      toast.error(error.message || "Couldn't generate the quiz.");
    } finally {
      setGenerating(false);
    }
  };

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

  return (
    <div className="space-y-5">
      <div className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-base font-bold">Generate a quiz</h2>
          <p className="text-sm text-ink-400">Multiple-choice questions with explanations, based only on this document.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} className="field !w-auto" disabled={generating} aria-label="Number of questions">
            {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} questions</option>)}
          </select>
          <Button icon={Sparkles} onClick={generate} loading={generating}>
            {generating ? "Writing questions…" : "Generate"}
          </Button>
        </div>
      </div>

      {generating && <AIProgress label="Writing your quiz" steps={["Reading the document", "Choosing what to test", "Writing questions and options", "Adding explanations"]} />}

      {loading ? (
        <Spinner />
      ) : quizzes.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No quizzes for this document yet" description="Generate one above to test what you remember." compact />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quizzes.map((quiz) => (
            <QuizCard key={quiz._id} quiz={quiz} onStart={start} onRetake={retake} onDelete={setToDelete} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this quiz?"
        message={`"${toDelete?.title}" and its results will be permanently deleted.`}
      />
    </div>
  );
};

export default QuizManager;
