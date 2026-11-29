import React, { useState } from "react";
import { Star, RotateCcw } from "lucide-react";

const difficultyStyles = {
  easy: "bg-leaf-50 text-leaf-700",
  medium: "bg-marker-soft text-ink-800",
  hard: "bg-rose-50 text-rose-ink",
};

// 3D flip card. Can be controlled (flipped + onFlip) or uncontrolled.
const Flashcard = ({ flashcard, onToggleStar, flipped, onFlip, size = "lg" }) => {
  const [internal, setInternal] = useState(false);
  const isFlipped = flipped ?? internal;
  const flip = () => (onFlip ? onFlip(!isFlipped) : setInternal((v) => !v));

  if (!flashcard) return null;

  const height = size === "lg" ? "min-h-[320px] sm:min-h-[360px]" : "min-h-[220px]";
  const textSize = size === "lg" ? "text-xl sm:text-2xl" : "text-base";

  const renderFace = (back) => (
    <div
      className={`absolute inset-0 flex flex-col rounded-[24px] border p-6 [backface-visibility:hidden] sm:p-8 ${
        back ? "border-ink-900 bg-ink-950 text-white [transform:rotateY(180deg)]" : "border-ink-100 bg-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`chip ${back ? "bg-white/10 text-marker" : "bg-ink-50 text-ink-600"}`}>{back ? "Answer" : "Question"}</span>
        <div className="flex items-center gap-2">
          {flashcard.difficulty && (
            <span className={`chip capitalize ${back ? "bg-white/10 text-ink-200" : difficultyStyles[flashcard.difficulty]}`}>
              {flashcard.difficulty}
            </span>
          )}
          {onToggleStar && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleStar(flashcard._id);
              }}
              className={`rounded-lg p-1.5 transition-colors ${back ? "hover:bg-white/10" : "hover:bg-marker-soft"}`}
              aria-label={flashcard.isStarred ? "Remove from favorites" : "Add to favorites"}
            >
              <Star size={19} className={flashcard.isStarred ? "fill-marker text-marker" : back ? "text-ink-400" : "text-ink-300"} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center py-6 text-center">
        <p className={`font-display font-semibold leading-snug ${textSize} ${back ? "text-white" : "text-ink-900"}`}>
          {back ? flashcard.answer || flashcard.back : flashcard.question || flashcard.front}
        </p>
      </div>

      <p className={`flex items-center justify-center gap-1.5 text-xs ${back ? "text-ink-400" : "text-ink-300"}`}>
        <RotateCcw size={12} />
        {back ? "Click to see the question" : "Click or press Space to reveal"}
      </p>
    </div>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={flip}
      onKeyDown={(e) => {
        if (e.key === "Enter") flip();
      }}
      aria-label={isFlipped ? "Show question" : "Show answer"}
      className={`group relative w-full cursor-pointer [perspective:1400px] ${height}`}
    >
      <div
        className={`absolute inset-0 transition-transform duration-500 [transform-style:preserve-3d] ${
          isFlipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {renderFace(false)}
        {renderFace(true)}
      </div>
    </div>
  );
};

export default Flashcard;
