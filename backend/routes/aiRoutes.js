import express from 'express';
import {
generateFlashcards,
generateQuiz,
generateSummary,
chat,
explainConcept,
getChatHistory,
clearChatHistory,
chatStream
} from '../controllers/aiController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/generate-flashcards', generateFlashcards);
router.post('/generate-quiz', generateQuiz);
router.post('/generate-summary', generateSummary) ;
router.post('/chat', chat);
router.post('/explain-concept', explainConcept);
router.post('/chat/stream', chatStream);
router.get('/chat-history/:documentId', getChatHistory);
router.delete('/chat-history/:documentId', clearChatHistory);

export default router;