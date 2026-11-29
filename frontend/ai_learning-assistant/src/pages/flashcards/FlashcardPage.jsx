import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Star,
  Check,
  RotateCcw,
  Trophy,
  Layers,
} from "lucide-react";

import flashcardService from "../../services/flashcardService";
import Spinner from "../../components/common/Spinner";
import EmptyState from "../../components/common/EmptyState";
import ProgressBar from "../../components/common/ProgressBar";
import Flashcard from "../../components/flashcards/Flashcard";

const shuffleArray = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Study mode for one flashcard set: /flashcards/:setId
const FlashcardStudy = ({ setId }) => {
  const [set, setSet] = useState(null);
  const [loading, setLoading] = useState(true);

  const [deck, setDeck] = useState([]); // array of card ids in study order
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [answers, setAnswers] = useState({}); // cardId -> true (knew) | false (learning)
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    flashcardService
      .getFlashcardSet(setId)
      .then((data) => {
        setSet(data);
        setDeck((data?.cards || []).map((c) => c._id));
      })
      .catch((error) => toast.error(error.message || "Couldn't load this set."))
      .finally(() => setLoading(false));
  }, [setId]);

  const cardsById = useMemo(() => Object.fromEntries((set?.cards || []).map((c) => [c._id, c])), [set]);
  const current = cardsById[deck[index]];

  const restart = (ids) => {
    setDeck(ids);
    setIndex(0);
    setFlipped(false);
    setAnswers({});
    setFinished(false);
  };

  const goTo = useCallback(
    (next) => {
      if (next < 0 || next >= deck.length) return;
      setFlipped(false);
      // let the card flip back before swapping content
      setTimeout(() => setIndex(next), flipped ? 180 : 0);
    },
    [deck.length, flipped]
  );

  const assess = useCallback(
    async (known) => {
      if (!current) return;
      setAnswers((a) => ({ ...a, [current._id]: known }));
      flashcardService.reviewFlashcard(current._id, { known }).catch(() => {});
      if (index + 1 >= deck.length) {
        setFinished(true);
      } else {
        goTo(index + 1);
      }
    },
    [current, index, deck.length, goTo]
  );

  const toggleStar = async (cardId) => {
    try {
      await flashcardService.toggleStar(cardId);
      setSet((s) => ({
        ...s,
        cards: s.cards.map((c) => (c._id === cardId ? { ...c, isStarred: !c.isStarred } : c)),
      }));
    } catch {
      toast.error("Couldn't update favorites.");
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (finished || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") goTo(index + 1);
      else if (e.key === "ArrowLeft") goTo(index - 1);
      else if (e.key === "1" && flipped) assess(false);
      else if (e.key === "2" && flipped) assess(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, flipped, finished, goTo, assess]);

  if (loading) return <Spinner label="Shuffling the deck…" />;
  if (!set) {
    return <EmptyState icon={Layers} title="Flashcard set not found" description="It may have been deleted." buttonText="All flashcards" onActionClick={() => (window.location.href = "/flashcards")} />;
  }

  const title = set.documentId?.title || "Flashcard set";
  const knew = Object.values(answers).filter(Boolean).length;
  const learning = Object.values(answers).filter((v) => v === false).length;
  const progress = deck.length ? Math.round((Object.keys(answers).length / deck.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to={set.documentId?._id ? `/documents/${set.documentId._id}?tab=flashcards` : "/flashcards"} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-900">
        <ArrowLeft size={15} />
        {title}
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Study session</h1>
          <p className="text-sm text-ink-400">{set.cards.length} cards from “{title}”</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              const next = !starredOnly;
              const ids = set.cards.filter((c) => !next || c.isStarred).map((c) => c._id);
              if (next && ids.length === 0) return toast("Star some cards first.");
              setStarredOnly(next);
              restart(ids);
            }}
            className={starredOnly ? "btn-ink" : "btn-secondary"}
          >
            <Star size={15} className={starredOnly ? "fill-marker text-marker" : ""} />
            Starred only
          </button>
          <button onClick={() => restart(shuffleArray(deck))} className="btn-secondary" aria-label="Shuffle">
            <Shuffle size={15} />
            Shuffle
          </button>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-4">
        <ProgressBar value={progress} tone="leaf" />
        <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-600">
          {Math.min(index + 1, deck.length)} / {deck.length}
        </span>
      </div>

      {finished ? (
        <div className="panel animate-flip-in p-8 text-center sm:p-12">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-marker text-ink-950">
            <Trophy size={26} />
          </span>
          <h2 className="text-2xl font-bold">Session complete</h2>
          <p className="mt-2 text-ink-400">
            You knew <span className="marker font-semibold text-ink-900">{knew} of {deck.length}</span> cards.
          </p>
          <div className="mx-auto mt-7 grid max-w-sm grid-cols-2 gap-3">
            <div className="rounded-2xl bg-leaf-50 p-4">
              <p className="font-display text-3xl font-bold text-leaf-700">{knew}</p>
              <p className="text-xs font-medium text-leaf-700">Knew it</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4">
              <p className="font-display text-3xl font-bold text-rose-ink">{learning}</p>
              <p className="text-xs font-medium text-rose-ink">Still learning</p>
            </div>
          </div>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
            {learning > 0 && (
              <button className="btn-primary" onClick={() => restart(deck.filter((id) => answers[id] === false))}>
                <RotateCcw size={15} />
                Review the {learning} missed {learning === 1 ? "card" : "cards"}
              </button>
            )}
            <button className="btn-secondary" onClick={() => restart(set.cards.map((c) => c._id))}>
              Restart all cards
            </button>
          </div>
        </div>
      ) : current ? (
        <>
          <div key={current._id} className="animate-flip-in">
            <Flashcard flashcard={current} flipped={flipped} onFlip={setFlipped} onToggleStar={toggleStar} />
          </div>

          <div className="mt-5 grid grid-cols-[auto_1fr_auto] items-center gap-3">
            <button onClick={() => goTo(index - 1)} disabled={index === 0} className="btn-secondary !h-11 !w-11 !p-0" aria-label="Previous card">
              <ChevronLeft size={18} />
            </button>

            {flipped ? (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => assess(false)} className="btn border border-rose-200 bg-rose-50 !py-3 text-rose-ink hover:bg-rose-100">
                  <RotateCcw size={15} />
                  Still learning
                </button>
                <button onClick={() => assess(true)} className="btn bg-leaf-500 !py-3 text-white hover:bg-leaf-600">
                  <Check size={15} />
                  I knew it
                </button>
              </div>
            ) : (
              <button onClick={() => setFlipped(true)} className="btn-ink !py-3">Reveal answer</button>
            )}

            <button onClick={() => goTo(index + 1)} disabled={index >= deck.length - 1} className="btn-secondary !h-11 !w-11 !p-0" aria-label="Next card">
              <ChevronRight size={18} />
            </button>
          </div>

          <p className="mt-4 hidden text-center text-xs text-ink-400 sm:block">
            Shortcuts: Space to flip, ← → to move, 1 = still learning, 2 = knew it
          </p>
        </>
      ) : (
        <EmptyState icon={Layers} title="This set has no cards" compact />
      )}
    </div>
  );
};

const FlashcardPage = () => {
  const { setId, id } = useParams();

  // Legacy route /documents/:id/flashcards → the document's Flashcards tab
  if (!setId && id) return <Navigate to={`/documents/${id}?tab=flashcards`} replace />;

  return <FlashcardStudy setId={setId} />;
};

export default FlashcardPage;
