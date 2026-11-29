import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Sparkles, Layers } from "lucide-react";

import flashcardService from "../../services/flashcardService";
import aiService from "../../services/aiService";
import Spinner from "../common/Spinner";
import EmptyState from "../common/EmptyState";
import ConfirmDialog from "../common/ConfirmDialog";
import Button from "../common/Button";
import AIProgress from "../common/AIProgress";
import FlashcardSetCard from "./FlashcardSetCard";

const FlashcardManager = ({ documentId }) => {
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [count, setCount] = useState(10);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSets = useCallback(async () => {
    try {
      setLoading(true);
      const response = await flashcardService.getFlashcardsForDocument(documentId);
      setSets(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      toast.error(error.message || "Couldn't load flashcards.");
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (documentId) fetchSets();
  }, [documentId, fetchSets]);

  const generate = async () => {
    try {
      setGenerating(true);
      await aiService.generateFlashcards(documentId, { count });
      toast.success(`${count} flashcards generated.`);
      fetchSets();
    } catch (error) {
      toast.error(error.message || "Couldn't generate flashcards.");
    } finally {
      setGenerating(false);
    }
  };

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await flashcardService.deleteFlashcardSet(toDelete._id);
      setSets((prev) => prev.filter((s) => s._id !== toDelete._id));
      toast.success("Flashcard set deleted.");
      setToDelete(null);
    } catch (error) {
      toast.error(error.message || "Couldn't delete the set.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-base font-bold">Generate a new set</h2>
          <p className="text-sm text-ink-400">Gemini picks the key facts of this document and writes question/answer cards.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="field !w-auto" disabled={generating} aria-label="Number of cards">
            {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} cards</option>)}
          </select>
          <Button icon={Sparkles} onClick={generate} loading={generating}>
            {generating ? "Generating…" : "Generate"}
          </Button>
        </div>
      </div>

      {generating && <AIProgress label="Writing your flashcards" steps={["Reading the document", "Picking the key facts", "Writing questions and answers", "Checking for duplicates"]} />}

      {loading ? (
        <Spinner />
      ) : sets.length === 0 ? (
        <EmptyState icon={Layers} title="No flashcards for this document yet" description="Generate a set above, then study it with the flip-card mode." compact />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sets.map((set) => (
            <FlashcardSetCard key={set._id} flashcardSet={set} onDelete={setToDelete} showDocument={false} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this flashcard set?"
        message={`The ${toDelete?.cards?.length || 0} cards in this set and their review progress will be deleted.`}
      />
    </div>
  );
};

export default FlashcardManager;
