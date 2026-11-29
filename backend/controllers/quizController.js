
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import { logActivity } from "../utils/activityLogger.js";

// ==========================================
// VALIDATE MONGODB OBJECT ID
// ==========================================
const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ==========================================
// GET ALL QUIZZES
// ==========================================
export const getQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({
      userId: req.user._id,
    })
      .populate("documentId", "title fileName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET QUIZ BY ID
// ==========================================
export const getQuizById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    const quiz = await Quiz.findOne({
      _id: id,
      userId: req.user._id,
    }).populate("documentId", "title fileName");

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// SUBMIT QUIZ
// ==========================================
export const submitQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { answers } = req.body;

    // Validate quiz ID
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    // Validate answers
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: "Answers must be an array",
      });
    }

    // Find quiz belonging to authenticated user
    const quiz = await Quiz.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    // Prevent submitting the same quiz twice
    if (quiz.completedAt) {
      return res.status(400).json({
        success: false,
        message: "This quiz has already been submitted",
      });
    }

    if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This quiz has no questions",
      });
    }

    const userAnswers = [];
    const answeredIndexes = new Set();

    let score = 0;

    // Process answers
    for (const answer of answers) {
      const { questionIndex, selectedAnswer } = answer;

      // Validate question index
      if (
        !Number.isInteger(questionIndex) ||
        questionIndex < 0 ||
        questionIndex >= quiz.questions.length
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid question index: ${questionIndex}`,
        });
      }

      // Prevent duplicate answers for the same question
      if (answeredIndexes.has(questionIndex)) {
        return res.status(400).json({
          success: false,
          message: `Duplicate answer for question ${questionIndex}`,
        });
      }

      answeredIndexes.add(questionIndex);

      // Validate selected answer
      if (
        typeof selectedAnswer !== "string" ||
        !selectedAnswer.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid selected answer",
        });
      }

      const question = quiz.questions[questionIndex];

      // Ensure selected answer belongs to question options
      const isValidOption = question.options.some(
        (option) =>
          option.trim().toLowerCase() ===
          selectedAnswer.trim().toLowerCase()
      );

      if (!isValidOption) {
        return res.status(400).json({
          success: false,
          message: `Invalid option for question ${questionIndex}`,
        });
      }

      // Check answer
      const isCorrect =
        question.correctAnswer.trim().toLowerCase() ===
        selectedAnswer.trim().toLowerCase();

      if (isCorrect) {
        score++;
      }

      userAnswers.push({
        questionIndex,
        selectedAnswer: selectedAnswer.trim(),
        isCorrect,
        answeredAt: new Date(),
      });
    }

    // Save quiz results
    quiz.userAnswers = userAnswers;
    quiz.score = score;
    quiz.completedAt = new Date();

    await quiz.save();

    const totalQuestions = quiz.questions.length;

    const percentage =
      totalQuestions > 0
        ? Math.round((score / totalQuestions) * 100)
        : 0;

    logActivity(req.user._id, "quiz_completed", {
      documentId: quiz.documentId,
      meta: { title: quiz.title, score, totalQuestions, percentage },
    });

    // Prepare detailed results
    const results = quiz.questions.map((question, index) => {
      const userAnswer = userAnswers.find(
        (answer) => answer.questionIndex === index
      );

      return {
        questionIndex: index,
        question: question.question,
        options: question.options,
        selectedAnswer: userAnswer?.selectedAnswer || null,
        correctAnswer: question.correctAnswer,
        isCorrect: userAnswer?.isCorrect || false,
        explanation: question.explanation,
        difficulty: question.difficulty,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Quiz submitted successfully",
      data: {
        quizId: quiz._id,
        title: quiz.title,
        score,
        totalQuestions,
        answeredQuestions: userAnswers.length,
        unansweredQuestions: totalQuestions - userAnswers.length,
        percentage,
        completedAt: quiz.completedAt,
        userAnswers,
        questions: results,
      },
    });
  } catch (error) {
    console.error("Submit quiz error:", error);
    next(error);
  }
};

// ==========================================
// GET QUIZ RESULTS
// ==========================================
export const getQuizResults = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate quiz ID
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    // Find quiz belonging to authenticated user
    const quiz = await Quiz.findOne({
      _id: id,
      userId: req.user._id,
    }).populate("documentId", "title fileName");

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    if (!quiz.completedAt) {
      return res.status(400).json({
        success: false,
        message: "This quiz has not been completed yet",
      });
    }

    const totalQuestions = quiz.questions.length;

    // Prepare detailed results
    const results = quiz.questions.map((question, index) => {
      const userAnswer = quiz.userAnswers.find(
        (answer) => answer.questionIndex === index
      );

      return {
        questionIndex: index,
        question: question.question,
        options: question.options,
        selectedAnswer: userAnswer?.selectedAnswer || null,
        correctAnswer: question.correctAnswer,
        isCorrect: userAnswer?.isCorrect || false,
        explanation: question.explanation,
        difficulty: question.difficulty,
      };
    });

    const correctAnswers = quiz.userAnswers.filter(
      (answer) => answer.isCorrect
    ).length;

    const answeredQuestions = quiz.userAnswers.length;

    const percentage =
      totalQuestions > 0
        ? Math.round((correctAnswers / totalQuestions) * 100)
        : 0;

    return res.status(200).json({
      success: true,
      message: "Quiz results retrieved successfully",
      data: {
        quizId: quiz._id,
        title: quiz.title,
        document: quiz.documentId,
        description: quiz.description,
        score: quiz.score,
        correctAnswers,
        totalQuestions,
        answeredQuestions,
        unansweredQuestions: totalQuestions - answeredQuestions,
        percentage,
        completedAt: quiz.completedAt,
        results,
      },
    });
  } catch (error) {
    console.error("Get quiz results error:", error);
    next(error);
  }
};

// ==========================================
// DELETE QUIZ
// ==========================================
export const deleteQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    const quiz = await Quiz.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz deleted successfully",
    });
  } catch (error) {
    console.error("Delete quiz error:", error);
    next(error);
  }
};

// ==========================================
// GET ALL QUIZZES FOR A DOCUMENT
// ==========================================
export const getQuizzesByDocument = async (req, res, next) => {
  try {
    const { documentId } = req.params;

    if (!isValidId(documentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const quizzes = await Quiz.find({
      documentId,
      userId: req.user._id,
    })
      .populate("documentId", "title fileName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    });
  } catch (error) {
    console.error("Get quizzes by document error:", error);
    next(error);
  }
};


// ==========================================
// RETAKE QUIZ (creates a fresh attempt, keeps history)
// POST /api/quiz/:id/retake
// ==========================================
export const retakeQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID",
      });
    }

    const original = await Quiz.findOne({ _id: id, userId: req.user._id });

    if (!original) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    const baseTitle = original.title.replace(/\s*\(Retake #\d+\)$/, "");
    const attempts = await Quiz.countDocuments({
      userId: req.user._id,
      documentId: original.documentId,
      title: { $regex: `^${baseTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}` },
    });

    const quiz = await Quiz.create({
      userId: req.user._id,
      documentId: original.documentId,
      title: `${baseTitle} (Retake #${attempts})`,
      questions: original.questions.map((q) => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
      })),
      totalQuestions: original.questions.length,
    });

    return res.status(201).json({
      success: true,
      message: "New attempt created",
      data: quiz,
    });
  } catch (error) {
    next(error);
  }
};
