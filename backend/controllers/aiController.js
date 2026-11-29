
import mongoose from "mongoose";

import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";

import * as geminiService from "../utils/geminiService.js";
import { findRelevantChunks } from "../utils/textChunker.js";
import { logActivity } from "../utils/activityLogger.js";

// Helper: retrieve and validate the user's document
const getUserDocument = async (documentId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    const error = new Error("Invalid document ID");
    error.statusCode = 400;
    throw error;
  }

  const document = await Document.findOne({
    _id: documentId,
    userId,
  });

  if (!document) {
    const error = new Error("Document not found");
    error.statusCode = 404;
    throw error;
  }

  if (document.status !== "ready") {
    const error = new Error("Document is not ready yet");
    error.statusCode = 400;
    throw error;
  }

  if (!document.extractedText?.trim()) {
    const error = new Error("No text found in this document");
    error.statusCode = 400;
    throw error;
  }

  return document;
};

// Helper: get document text
const getDocumentText = (document) => {
  if (document.chunks?.length) {
    return document.chunks
      .map((chunk) => chunk.content)
      .join("\n\n");
  }

  return document.extractedText;
};

// ==========================================
// 1. GENERATE FLASHCARDS
// POST /api/ai/generate-flashcards
// ==========================================

export const generateFlashcards = async (req, res, next) => {
  try {
    const { documentId } = req.body;

    const count = Math.min(
      Math.max(Number(req.body.count) || 10, 1),
      30
    );

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required",
      });
    }

    const document = await getUserDocument(
      documentId,
      req.user._id
    );

    const text = getDocumentText(document);

    console.log("Document retrieved successfully");
    console.log("Text length:", text.length);
    console.log("Generating", count, "flashcards...");

    const cards = await geminiService.generateFlashcards(
      text,
      count
    );

    if (!cards || cards.length === 0) {
      return res.status(502).json({
        success: false,
        message: "AI could not generate flashcards",
      });
    }

    console.log("Flashcards generated:", cards.length);

    const flashcardSet = await Flashcard.create({
      userId: req.user._id,
      documentId: document._id,
      cards,
    });

    logActivity(req.user._id, "flashcards_generated", {
      documentId: document._id,
      meta: { title: document.title, count: cards.length },
    });

    return res.status(201).json({
      success: true,
      message: "Flashcards generated successfully",
      data: flashcardSet,
    });

  } catch (error) {
    console.error("Generate flashcards error:", error.message);
    next(error);
  }
};


// ==========================================
// 2. GENERATE QUIZ
// POST /api/ai/generate-quiz
// ==========================================

export const generateQuiz = async (req, res, next) => {
  try {
    const { documentId } = req.body;

    const numQuestions = Math.min(
      Math.max(Number(req.body.numQuestions) || 5, 1),
      20
    );

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required",
      });
    }

    const document = await getUserDocument(
      documentId,
      req.user._id
    );

    const text = getDocumentText(document);

    const questions = await geminiService.generateQuiz(
      text,
      numQuestions
    );

    if (!questions || questions.length === 0) {
      return res.status(502).json({
        success: false,
        message: "AI could not generate quiz questions",
      });
    }

    const quiz = await Quiz.create({
      userId: req.user._id,
      documentId: document._id,
      title: `Quiz - ${document.title}`,
      questions,
      totalQuestions: questions.length,
    });

    logActivity(req.user._id, "quiz_generated", {
      documentId: document._id,
      meta: { title: quiz.title, count: questions.length },
    });

    return res.status(201).json({
      success: true,
      message: "Quiz generated successfully",
      data: quiz,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. GENERATE DOCUMENT SUMMARY
// POST /api/ai/generate-summary
// ==========================================

export const generateSummary = async (req, res, next) => {
  try {
    const { documentId, refresh } = req.body;

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required",
      });
    }

    const document = await getUserDocument(
      documentId,
      req.user._id
    );

    // Summary already generated → return it instantly
    if (!refresh && document.summary?.content) {
      return res.status(200).json({
        success: true,
        cached: true,
        message: "Summary loaded",
        data: {
          documentId: document._id,
          title: document.title,
          summary: document.summary.content,
          generatedAt: document.summary.generatedAt,
        },
      });
    }

    const text = getDocumentText(document);

    const summary = await geminiService.generateSummary(text);

    if (summary) {
      await Document.updateOne(
        { _id: document._id },
        { $set: { summary: { content: summary, generatedAt: new Date() } } }
      );
    }

    if (!summary) {
      return res.status(502).json({
        success: false,
        message: "AI could not generate the summary",
      });
    }

    logActivity(req.user._id, "summary_generated", {
      documentId: document._id,
      meta: { title: document.title },
    });

    return res.status(200).json({
      success: true,
      message: "Summary generated successfully",
      data: {
        documentId: document._id,
        title: document.title,
        summary,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. CHAT WITH DOCUMENT
// POST /api/ai/chat
// ==========================================

export const chat = async (req, res, next) => {
  try {
    const { documentId, message } = req.body;

    if (!documentId || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Document ID and message are required",
      });
    }

    const document = await getUserDocument(
      documentId,
      req.user._id
    );

    let relevantChunks = [];

    if (document.chunks?.length) {
      relevantChunks = findRelevantChunks(
        document.chunks,
        message,
        4
      );
    }

    const context = relevantChunks.length
      ? relevantChunks.map((chunk) => chunk.content).join("\n\n")
      : document.extractedText.substring(0, 15000);

    const answer = await geminiService.generateChat(
      context,
      message
    );

    // Find existing conversation
    let chatHistory = await ChatHistory.findOne({
      userId: req.user._id,
      documentId: document._id,
    });

    // Create conversation if it does not exist
    if (!chatHistory) {
      chatHistory = new ChatHistory({
        userId: req.user._id,
        documentId: document._id,
        messages: [],
      });
    }

    // Save user message
    chatHistory.messages.push({
      role: "user",
      content: message.trim(),
      relevantChunks: relevantChunks.map(
        (chunk) => chunk.chunkIndex
      ),
    });

    // Save AI response
    chatHistory.messages.push({
      role: "assistant",
      content: answer,
      relevantChunks: relevantChunks.map(
        (chunk) => chunk.chunkIndex
      ),
    });

    await chatHistory.save();

    logActivity(req.user._id, "chat_message", {
      documentId: document._id,
      meta: { title: document.title },
    });

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully",
      data: {
        question: message,
        answer,
        documentId: document._id,
        chatHistory,
      },
    });

  } catch (error) {
    next(error);
  }
};

export const explainConcept = async (req, res, next) => {
  try {
    const { documentId, concept } = req.body;

    if (!documentId || !concept?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Document ID and concept are required",
      });
    }

    const document = await getUserDocument(
      documentId,
      req.user._id
    );

    const text = getDocumentText(document);

    const explanation = await geminiService.generateChat(
      text.substring(0, 15000),
      `Explain the following concept in a simple and detailed way: ${concept}. Include an example if possible.`
    );

    logActivity(req.user._id, "concept_explained", {
      documentId: document._id,
      meta: { title: document.title, concept: concept.trim() },
    });

    return res.status(200).json({
      success: true,
      message: "Concept explained successfully",
      data: {
        concept,
        explanation,
        documentId: document._id,
      },
    });

  } catch (error) {
    next(error);
  }
};
export const getChatHistory = async (req, res, next) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required",
      });
    }

    const history = await ChatHistory.findOne({
      userId: req.user._id,
      documentId,
    });

    return res.status(200).json({
      success: true,
      data: history ? history.messages : [],
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CLEAR CHAT HISTORY
// DELETE /api/ai/chat-history/:documentId
// ==========================================
export const clearChatHistory = async (req, res, next) => {
  try {
    await ChatHistory.deleteOne({
      userId: req.user._id,
      documentId: req.params.documentId,
    });

    return res.status(200).json({
      success: true,
      message: "Chat history cleared",
    });
  } catch (error) {
    next(error);
  }
};


// ==========================================
// CHAT WITH DOCUMENT (STREAMING)
// POST /api/ai/chat/stream
// Server-Sent Events: the answer appears word by word
// ==========================================
export const chatStream = async (req, res, next) => {
  const { documentId, message } = req.body || {};

  if (!documentId || !message?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Document ID and message are required",
    });
  }

  let document;
  try {
    document = await getUserDocument(documentId, req.user._id);
  } catch (error) {
    return next(error);
  }

  const relevantChunks = document.chunks?.length
    ? findRelevantChunks(document.chunks, message, 4)
    : [];

  const context = relevantChunks.length
    ? relevantChunks.map((chunk) => chunk.content).join("\n\n")
    : document.extractedText.substring(0, 15000);

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable Nginx buffering
  res.flushHeaders?.();

  const send = (payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

  let clientGone = false;
  req.on("close", () => {
    clientGone = true;
  });

  try {
    const answer = await geminiService.streamChat(context, message, (token) => {
      if (!clientGone) send({ token });
    });

    // Save the exchange
    const chunkIds = relevantChunks.map((chunk) => chunk.chunkIndex);
    await ChatHistory.findOneAndUpdate(
      { userId: req.user._id, documentId: document._id },
      {
        $push: {
          messages: {
            $each: [
              { role: "user", content: message.trim(), relevantChunks: chunkIds },
              { role: "assistant", content: answer, relevantChunks: chunkIds },
            ],
          },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    logActivity(req.user._id, "chat_message", {
      documentId: document._id,
      meta: { title: document.title },
    });

    if (!clientGone) send({ done: true });
  } catch (error) {
    console.error("Chat stream error:", error.message);
    const status = Number(error.status);
    const message =
      status === 429
        ? "AI quota reached. Please wait a moment and try again."
        : status === 503
          ? "The AI service is temporarily overloaded. Please try again."
          : error.message || "The AI could not answer.";
    if (!clientGone) send({ error: message });
  } finally {
    res.end();
  }
};
