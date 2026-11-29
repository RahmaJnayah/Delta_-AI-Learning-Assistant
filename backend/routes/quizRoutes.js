
import express from "express";

import {
  getQuizzes,
  getQuizById,
  getQuizzesByDocument,
  submitQuiz,
  getQuizResults,
  deleteQuiz,
  retakeQuiz,
} from "../controllers/quizController.js";

import protect from "../middleware/auth.js";

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(protect);

// Récupérer les quiz associés à un document
router.get("/document/:documentId", getQuizzesByDocument);

// Récupérer tous les quiz de l'utilisateur
router.get("/", getQuizzes);

// Récupérer un quiz par son ID
router.get("/:id", getQuizById);

// Soumettre les réponses d'un quiz
router.post("/:id/submit", submitQuiz);

// Repasser un quiz (nouvelle tentative)
router.post("/:id/retake", retakeQuiz);

// Récupérer les résultats d'un quiz
router.get("/:id/results", getQuizResults);

// Supprimer un quiz
router.delete("/:id", deleteQuiz);

export default router;
