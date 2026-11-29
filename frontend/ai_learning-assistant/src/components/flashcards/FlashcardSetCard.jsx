import React from "react";
import { Link } from "react-router-dom";
import { Layers, Trash2, Star, Play } from "lucide-react";
import ProgressBar from "../common/ProgressBar";
import { formatDate } from "../../utils/format";

// Card used on the "All flashcards" page and in a document's Flashcards tab
const FlashcardSetCard = ({ flashcardSet, onDelete, showDocument = true }) => {
  if (!flashcardSet) return null;

  const cards = flashcardSet.cards || [];
  const reviewed = cards.filter((c) => c.reviewCount > 0).length;
  const mastered = cards.filter((c) => c.mastered).length;
  const starred = cards.filter((c) => c.isStarred).length;
  const progress = cards.length ? Math.round((reviewed / cards.length) * 100) : 0;
  const title = flashcardSet.documentId?.title || flashcardSet.title || "Flashcard set";

  return (
    <article className="tile group flex flex-col p-5 transition-colors hover:border-ink-200">
      {/* Stacked-cards glyph */}
      <div className="mb-4 flex items-start justify-between">
        <div className="relative h-11 w-14">
          <span className="absolute left-2 top-0 h-9 w-11 rotate-6 rounded-lg border border-ink-100 bg-marker-soft" />
          <span className="absolute left-0 top-1.5 flex h-9 w-11 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-700">
            <Layers size={16} />
          </span>
        </div>
        {onDelete && (
          <button type="button" onClick={() => onDelete(flashcardSet)} className="btn-icon opacity-60 group-hover:opacity-100" aria-label="Delete set">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug">
        {showDocument ? title : `${cards.length} cards`}
      </h3>
      <p className="mt-1 text-xs text-ink-400">
        {showDocument ? `${cards.length} cards, ` : ""}created {formatDate(flashcardSet.createdAt)}
      </p>

      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="font-medium text-ink-500">Reviewed</span>
          <span className="font-semibold tabular-nums text-ink-800">{reviewed}/{cards.length}</span>
        </div>
        <ProgressBar value={progress} tone="leaf" />
      </div>

      <div className="mt-3 flex gap-2 text-xs text-ink-500">
        {mastered > 0 && <span className="chip bg-leaf-50 text-leaf-700">{mastered} mastered</span>}
        {starred > 0 && <span className="chip bg-marker-soft text-ink-800"><Star size={11} className="fill-current" /> {starred}</span>}
      </div>

      <Link to={`/flashcards/${flashcardSet._id}`} className="btn-ink mt-5 w-full">
        <Play size={14} />
        Study
      </Link>
    </article>
  );
};

export default FlashcardSetCard;
