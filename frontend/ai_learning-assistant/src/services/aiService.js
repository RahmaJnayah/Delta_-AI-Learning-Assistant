
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// Generate Flashcards
const generateFlashcards = async (documentId, options = {}) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AI.GENERATE_FLASHCARDS,
      {
        documentId,
        ...options,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to generate flashcards",
    };
  }
};

// Generate Quiz
const generateQuiz = async (documentId, options = {}) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AI.GENERATE_QUIZ,
      {
        documentId,
        ...options,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to generate quiz",
    };
  }
};

// Generate Summary
const generateSummary = async (documentId, refresh = false) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AI.GENERATE_SUMMARY,
      {
        documentId,
        refresh,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to generate summary",
    };
  }
};

// AI Chat
const chat = async (documentId, message) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AI.CHAT,
      {
        documentId,
         message,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Chat request failed",
    };
  }
};

// Explain Concept
const explainConcept = async (documentId, concept) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AI.EXPLAIN_CONCEPT,
      {
        documentId,
        concept,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to explain concept",
    };
  }
};

// Get Chat History
const getChatHistory = async (documentId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.AI.GET_CHAT_HISTORY(documentId)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to get chat history",
    };
  }
};

// Clear chat history
const clearChatHistory = async (documentId) => {
  const response = await axiosInstance.delete(
    API_PATHS.AI.CLEAR_CHAT_HISTORY(documentId)
  );
  return response.data;
};

// Streaming chat: calls onToken(text) as the answer is written
const chatStream = async (documentId, message, onToken) => {
  const base = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "/api";
  const response = await fetch(`${base}/ai/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
    },
    body: JSON.stringify({ documentId, message }),
  });

  if (!response.ok || !response.body) {
    let msg = `Request failed (${response.status})`;
    try {
      msg = (await response.json()).message || msg;
    } catch {
      /* not JSON */
    }
    throw new Error(msg);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split("\n\n");
    buffer = events.pop();

    for (const event of events) {
      const line = event.trim();
      if (!line.startsWith("data:")) continue;
      const data = JSON.parse(line.slice(5).trim());
      if (data.error) throw new Error(data.error);
      if (data.token) {
        full += data.token;
        onToken(data.token, full);
      }
    }
  }

  return full;
};

// AI Service
const aiService = {
  generateFlashcards,
  generateQuiz,
  generateSummary,
  chat,
  explainConcept,
  getChatHistory,
  clearChatHistory,
  chatStream,
};

export default aiService;
