import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Star, Play } from "lucide-react";

import flashcardService from "../../services/flashcardService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import Flashcard from "../../components/flashcards/Flashcard";

const FavoritesPage = () => {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState("all");

  useEffect(() => {
    flashcardService
      .getStarredFlashcards()
      .then(setCards)
      .catch((error) => toast.error(error.message || "Couldn't load favorites."))
      .finally(() => setLoading(false));
  }, []);

  const documents = useMemo(() => {
    const map = new Map();
    cards.forEach((c) => map.set(String(c.documentId), c.documentTitle));
    return [...map.entries()];
  }, [cards]);

  const unstar = async (cardId) => {
    try {
      await flashcardService.toggleStar(cardId);
      setCards((prev) => prev.filter((c) => c._id !== cardId));
      toast.success("Removed from favorites.");
    } catch {
      toast.error("Couldn't update favorites.");
    }
  };

  const visible = doc === "all" ? cards : cards.filter((c) => String(c.documentId) === doc);
  const firstSet = visible[0]?.setId;

  return (
    <div>
      <PageHeader title="Favorites" subtitle="Cards you starred while studying. Keep the tricky ones here for a quick review before an exam." icon={Star}>
        {firstSet && (
          <Link to={`/flashcards/${firstSet}`} className="btn-primary">
            <Play size={14} />
            Study starred cards
          </Link>
        )}
      </PageHeader>

      {loading ? (
        <Spinner label="Loading favorites…" />
      ) : cards.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No favorite cards yet"
          description="While studying a set, tap the star on a card you want to come back to."
          buttonText="Browse flashcards"
          onActionClick={() => (window.location.href = "/flashcards")}
        />
      ) : (
        <>
          {documents.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2">
              <button onClick={() => setDoc("all")} className={`chip !px-3.5 !py-1.5 text-sm ${doc === "all" ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-ink-100"}`}>
                All ({cards.length})
              </button>
              {documents.map(([id, title]) => (
                <button key={id} onClick={() => setDoc(id)} className={`chip !px-3.5 !py-1.5 text-sm ${doc === id ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-ink-100"}`}>
                  {title}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((card) => (
              <div key={card._id}>
                <Flashcard flashcard={card} onToggleStar={unstar} size="sm" />
                <p className="mt-2 truncate px-1 text-xs text-ink-400">From {card.documentTitle}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default FavoritesPage;
