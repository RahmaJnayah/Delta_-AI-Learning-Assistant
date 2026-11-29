
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// Get all flashcard sets
const getAllFlashcardSets = async () => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.FLASHCARDS.GET_ALL_FLASHCARD_SETS
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch flashcard sets",
    };
  }
};

// Get flashcards for a specific document
const getFlashcardsForDocument = async (documentId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.FLASHCARDS.GET_FLASHCARDS_FOR_DOC(documentId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch flashcards",
    };
  }
};

// Get one flashcard set
const getFlashcardSet = async (setId) => {
  const response = await axiosInstance.get(API_PATHS.FLASHCARDS.GET_SET_BY_ID(setId));
  return response.data?.data;
};

// Get all starred cards
const getStarredFlashcards = async () => {
  const response = await axiosInstance.get(API_PATHS.FLASHCARDS.GET_STARRED);
  return response.data?.data || [];
};

// Review a flashcard (optionally with self-assessment: { known: true|false })
const reviewFlashcard = async (cardId, body = {}) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.FLASHCARDS.REVIEW_FLASHCARD(cardId),
      body
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to review flashcard",
    };
  }
};

// Toggle flashcard star
const toggleStar = async (cardId) => {
  try {
    const response = await axiosInstance.put(
      API_PATHS.FLASHCARDS.TOGGLE_STAR(cardId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to star flashcard",
    };
  }
};

// Delete a flashcard set
const deleteFlashcardSet = async (id) => {
  try {
    const response = await axiosInstance.delete(
      API_PATHS.FLASHCARDS.DELETE_FLASHCARD_SET(id)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to delete flashcards",
    };
  }
};

const flashcardService = {
  getAllFlashcardSets,
  getFlashcardsForDocument,
  getFlashcardSet,
  getStarredFlashcards,
  reviewFlashcard,
  toggleStar,
  deleteFlashcardSet,
};

export default flashcardService;
