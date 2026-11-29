
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// Get all quizzes of the user
const getAllQuizzes = async () => {
  const response = await axiosInstance.get(API_PATHS.QUIZZES.GET_ALL_QUIZZES);
  return response.data?.data || [];
};

// Create a new attempt of an existing quiz
const retakeQuiz = async (quizId) => {
  const response = await axiosInstance.post(API_PATHS.QUIZZES.RETAKE_QUIZ(quizId));
  return response.data?.data;
};

// Get quizzes for a specific document
const getQuizzesForDocument = async (documentId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.QUIZZES.GET_QUIZZES_FOR_DOC(documentId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch quizzes",
    };
  }
};

// Get quiz by ID
const getQuizById = async (quizId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.QUIZZES.GET_QUIZ_BY_ID(quizId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch quiz",
    };
  }
};

// Submit quiz answers
const submitQuiz = async (quizId, answers) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.QUIZZES.SUBMIT_QUIZ(quizId),
      { answers }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to submit quiz",
    };
  }
};

// Get quiz results
const getQuizResults = async (quizId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.QUIZZES.GET_QUIZ_RESULTS(quizId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch quiz results",
    };
  }
};

// Delete quiz
const deleteQuiz = async (quizId) => {
  try {
    const response = await axiosInstance.delete(
      API_PATHS.QUIZZES.DELETE_QUIZ(quizId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to delete quiz",
    };
  }
};

const quizService = {
  getAllQuizzes,
  retakeQuiz,
  getQuizzesForDocument,
  getQuizById,
  submitQuiz,
  getQuizResults,
  deleteQuiz,
};

export default quizService;
