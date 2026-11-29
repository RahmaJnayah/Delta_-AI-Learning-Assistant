import express from "express";
import {
  getFlashcards,
  getAllFlashcardSets,
  getFlashcardSetById,
  getStarredFlashcards,
  reviewFlashcard,
  toggleStarFlashcard,
  deleteFlashcardSet,
} from "../controllers/flashcardController.js";
import protect from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/", getAllFlashcardSets);
router.get("/starred", getStarredFlashcards);
router.get("/set/:id", getFlashcardSetById);
router.get("/:documentId", getFlashcards);
router.post("/:cardId/review", reviewFlashcard);
router.put("/:cardId/star", toggleStarFlashcard);
router.delete("/:id", deleteFlashcardSet);

export default router;
