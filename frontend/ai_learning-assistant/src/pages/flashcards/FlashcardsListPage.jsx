import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Layers, Star, Search } from "lucide-react";

import flashcardService from "../../services/flashcardService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import StatCard from "../../components/common/StatCard";
import FlashcardSetCard from "../../components/flashcards/FlashcardSetCard";

const FlashcardsListPage = () => {
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    flashcardService
      .getAllFlashcardSets()
      .then((res) => setSets(Array.isArray(res?.data) ? res.data : []))
      .catch((error) => toast.error(error.message || "Couldn't load flashcards."))
      .finally(() => setLoading(false));
  }, []);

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

  const allCards = sets.flatMap((s) => s.cards || []);
  const reviewed = allCards.filter((c) => c.reviewCount > 0).length;
  const starred = allCards.filter((c) => c.isStarred).length;
  const visible = sets.filter((s) => (s.documentId?.title || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Flashcards" subtitle="Every set you generated, across all your documents.">
        <Link to="/favorites" className="btn-secondary">
          <Star size={15} />
          Favorites ({starred})
        </Link>
      </PageHeader>

      {loading ? (
        <Spinner label="Loading flashcards…" />
      ) : sets.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No flashcards yet"
          description="Open a document and use the Flashcards tab to generate your first set."
          buttonText="Go to documents"
          onActionClick={() => (window.location.href = "/documents")}
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Sets" value={sets.length} icon={Layers} tone="ink" />
            <StatCard label="Cards" value={allCards.length} tone="pen" />
            <StatCard label="Reviewed" value={`${allCards.length ? Math.round((reviewed / allCards.length) * 100) : 0}%`} hint={`${reviewed} of ${allCards.length} cards`} tone="leaf" highlight />
            <StatCard label="Starred" value={starred} icon={Star} tone="marker" />
          </div>

          <div className="relative mb-5 w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by document" className="field !pl-10" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map((set) => (
              <FlashcardSetCard key={set._id} flashcardSet={set} onDelete={setToDelete} />
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this flashcard set?"
        message="Its cards and review progress will be permanently deleted."
      />
    </div>
  );
};

export default FlashcardsListPage;
