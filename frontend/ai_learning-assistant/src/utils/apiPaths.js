
export const API_PATHS = {
  // ============================
  // AUTHENTICATION
  // Base: /api/auth
  // ============================
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    GET_PROFILE: "/auth/profile",
    UPDATE_PROFILE: "/auth/profile",
    CHANGE_PASSWORD: "/auth/change-password",
  },

  // ============================
  // DOCUMENTS
  // Base: /api/documents
  // ============================
  DOCUMENTS: {
    GET_DOCUMENTS: "/documents",
    UPLOAD: "/documents/upload",
    SEARCH: "/documents/search",

    GET_DOCUMENT_CONTENT: (id) =>
      `/documents/${id}/content`,

    GET_DOCUMENT_BY_ID: (id) =>
      `/documents/${id}`,

    UPDATE_DOCUMENT: (id) =>
      `/documents/${id}`,

    DELETE_DOCUMENT: (id) =>
      `/documents/${id}`,
  },

  // ============================
  // FLASHCARDS
  // Base: /api/flashcards
  // ============================
  FLASHCARDS: {
    GET_ALL_FLASHCARD_SETS: "/flashcards",
    GET_STARRED: "/flashcards/starred",

    GET_SET_BY_ID: (id) =>
      `/flashcards/set/${id}`,

    GET_FLASHCARDS_FOR_DOC: (documentId) =>
      `/flashcards/${documentId}`,

    REVIEW_FLASHCARD: (cardId) =>
      `/flashcards/${cardId}/review`,

    TOGGLE_STAR: (cardId) =>
      `/flashcards/${cardId}/star`,

    DELETE_FLASHCARD_SET: (id) =>
      `/flashcards/${id}`,
  },

  // ============================
  // AI
  // Base: /api/ai
  // ============================
  AI: {
    GENERATE_FLASHCARDS: "/ai/generate-flashcards",
    GENERATE_QUIZ: "/ai/generate-quiz",
    GENERATE_SUMMARY: "/ai/generate-summary",
    CHAT: "/ai/chat",
    EXPLAIN_CONCEPT: "/ai/explain-concept",

    GET_CHAT_HISTORY: (documentId) =>
      `/ai/chat-history/${documentId}`,

    CLEAR_CHAT_HISTORY: (documentId) =>
      `/ai/chat-history/${documentId}`,
  },

  // ============================
  // QUIZZES
  // Base: /api/quiz
  // ============================
  QUIZZES: {
    GET_ALL_QUIZZES: "/quiz",

    GET_QUIZZES_FOR_DOC: (documentId) =>
      `/quiz/document/${documentId}`,

    GET_QUIZ_BY_ID: (quizId) =>
      `/quiz/${quizId}`,

    SUBMIT_QUIZ: (quizId) =>
      `/quiz/${quizId}/submit`,

    RETAKE_QUIZ: (quizId) =>
      `/quiz/${quizId}/retake`,

    GET_QUIZ_RESULTS: (quizId) =>
      `/quiz/${quizId}/results`,

    DELETE_QUIZ: (quizId) =>
      `/quiz/${quizId}`,
  },

  // ============================
  // PROGRESS
  // Base: /api/progress
  // ============================
  PROGRESS: {
    GET_DASHBOARD: "/progress/dashboard",
  },

  // ============================
  // LEARNING ANALYTICS
  // Base: /api/analytics
  // ============================
  ANALYTICS: {
    OVERVIEW: "/analytics/overview",
    RECOMMENDATIONS: "/analytics/recommendations",
  },

  // ============================
  // ADMIN
  // Base: /api/admin
  // ============================
  ADMIN: {
    STATS: "/admin/stats",
    ACTIVITY: "/admin/activity",
    USERS: "/admin/users",
    USER: (id) => `/admin/users/${id}`,
    DOCUMENTS: "/admin/documents",
    DOCUMENT: (id) => `/admin/documents/${id}`,
  },
};

export default API_PATHS;
