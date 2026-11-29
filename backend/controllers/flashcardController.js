import Flashcard from "../models/Flashcard.js";
import Document from "../models/Document.js";
import mongoose from "mongoose";
import { logActivity } from "../utils/activityLogger.js";

// ============================================
// Helper: Validate MongoDB ID
// ============================================
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ============================================
// Helper: Find document belonging to user
// ============================================
const findUserDocument = async (documentId, userId) => {
    if (!isValidId(documentId)) return null;

    return Document.findOne({
        _id: documentId,
        userId
    });
};

// ============================================
// Get all flashcards for a document
// @route GET /api/flashcards/:documentId
// @access Private
// ============================================
export const getFlashcards = async (req, res, next) => {
    try {
        const { documentId } = req.params;

        const document = await findUserDocument(
            documentId,
            req.user._id
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const flashcards = await Flashcard.find({
            documentId: document._id,
            userId: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: flashcards.length,
            data: flashcards
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Get all flashcard sets for a user
// @route GET /api/flashcards
// @access Private
// ============================================
export const getAllFlashcardSets = async (req, res, next) => {
    try {
        const flashcardSets = await Flashcard.find({
            userId: req.user._id
        })
        .populate("documentId", "title fileName")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: flashcardSets.length,
            data: flashcardSets
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Mark flashcard as reviewed
// @route POST /api/flashcards/:cardId/review
// @access Private
// ============================================
export const reviewFlashcard = async (req, res, next) => {
  try {
    const { cardId } = req.params;

    if (!isValidId(cardId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid flashcard ID",
      });
    }

    // Find the flashcard set containing this individual card
    const flashcardSet = await Flashcard.findOne({
      userId: req.user._id,
      "cards._id": cardId,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        message: "Flashcard not found",
      });
    }

    // Find the individual card
    const card = flashcardSet.cards.id(cardId);

    if (!card) {
      return res.status(404).json({
        success: false,
        message: "Flashcard not found",
      });
    }

    // Update review information
    card.lastReviewed = new Date();
    card.reviewCount = (card.reviewCount || 0) + 1;

    // Optional self-assessment from the study mode ("I knew it" / "Still learning")
    if (typeof req.body?.known === "boolean") {
      card.knownCount = (card.knownCount || 0) + (req.body.known ? 1 : 0);
      card.mastered = req.body.known;
    }

    await flashcardSet.save();

    logActivity(req.user._id, "flashcard_reviewed", {
      documentId: flashcardSet.documentId,
      meta: { known: req.body?.known ?? null },
    });

    return res.status(200).json({
      success: true,
      message: "Flashcard marked as reviewed",
      data: card,
    });

  } catch (error) {
    console.error("Review flashcard error:", error);
    next(error);
  }
};

// ============================================
// Toggle star/favorite on flashcard
// @route PATCH /api/flashcards/:cardId/favorite
// @access Private
// ============================================

export const deleteFlashcardSet = async (req, res, next) => {
  try {
    const { id } = req.params;

    const flashcardSet = await Flashcard.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        message: "Flashcard set not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Flashcard set deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
export const toggleStarFlashcard = async (req, res, next) => {
  try {
    const { cardId } = req.params;

    const flashcardSet = await Flashcard.findOne({
      userId: req.user._id,
      "cards._id": cardId,
    });

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        message: "Flashcard not found",
      });
    }

    const card = flashcardSet.cards.id(cardId);

    card.isStarred = !card.isStarred;

    await flashcardSet.save();

    res.status(200).json({
      success: true,
      message: "Flashcard star status updated",
      data: card,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// Get a single flashcard set
// @route GET /api/flashcards/set/:id
// @access Private
// ============================================
export const getFlashcardSetById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid flashcard set ID",
      });
    }

    const flashcardSet = await Flashcard.findOne({
      _id: id,
      userId: req.user._id,
    }).populate("documentId", "title fileName");

    if (!flashcardSet) {
      return res.status(404).json({
        success: false,
        message: "Flashcard set not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: flashcardSet,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// Get all starred (favorite) flashcards
// @route GET /api/flashcards/starred
// @access Private
// ============================================
export const getStarredFlashcards = async (req, res, next) => {
  try {
    const sets = await Flashcard.find({
      userId: req.user._id,
      "cards.isStarred": true,
    }).populate("documentId", "title");

    const cards = [];

    sets.forEach((set) => {
      set.cards
        .filter((card) => card.isStarred)
        .forEach((card) => {
          cards.push({
            ...card.toObject(),
            setId: set._id,
            documentId: set.documentId?._id || null,
            documentTitle: set.documentId?.title || "Untitled document",
          });
        });
    });

    return res.status(200).json({
      success: true,
      count: cards.length,
      data: cards,
    });
  } catch (error) {
    next(error);
  }
};
