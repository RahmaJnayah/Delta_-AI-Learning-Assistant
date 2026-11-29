
import mongoose from "mongoose";

// ==========================================
// QUIZ SCHEMA
// ==========================================
const quizSchema = new mongoose.Schema(
  {
    // ==========================================
    // USER
    // ==========================================
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ==========================================
    // DOCUMENT
    // ==========================================
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    // ==========================================
    // QUIZ TITLE
    // ==========================================
    title: {
      type: String,
      required: true,
      trim: true,
    },

    // ==========================================
    // QUESTIONS
    // ==========================================
    questions: {
      type: [
        {
          question: {
            type: String,
            required: true,
            trim: true,
          },

          options: {
            type: [String],
            required: true,
            validate: {
              validator: function (options) {
                return (
                  Array.isArray(options) &&
                  options.length === 4 &&
                  options.every(
                    (option) =>
                      typeof option === "string" &&
                      option.trim().length > 0
                  )
                );
              },
              message:
                "Each question must have exactly 4 non-empty options.",
            },
          },

          correctAnswer: {
            type: String,
            required: true,
            trim: true,
          },

          explanation: {
            type: String,
            default: "",
            trim: true,
          },

          difficulty: {
            type: String,
            enum: ["easy", "medium", "hard"],
            default: "medium",
          },
        },
      ],
      validate: {
        validator: function (questions) {
          return Array.isArray(questions) && questions.length > 0;
        },
        message: "A quiz must contain at least one question.",
      },
    },

    // ==========================================
    // USER ANSWERS
    // ==========================================
    userAnswers: {
      type: [
        {
          questionIndex: {
            type: Number,
            required: true,
            min: 0,
          },

          selectedAnswer: {
            type: String,
            required: true,
            trim: true,
          },

          isCorrect: {
            type: Boolean,
            required: true,
          },

          answeredAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },

    // ==========================================
    // SCORE
    // ==========================================
    score: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ==========================================
    // TOTAL QUESTIONS
    // ==========================================
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },

    // ==========================================
    // COMPLETION DATE
    // ==========================================
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// VALIDATE CORRECT ANSWERS
// ==========================================
quizSchema.pre("validate", function () {
  if (!Array.isArray(this.questions)) return;

  for (const question of this.questions) {
    if (!question.options || !question.correctAnswer) continue;

    const validAnswer = question.options.some(
      (option) =>
        option.trim().toLowerCase() ===
        question.correctAnswer.trim().toLowerCase()
    );

    if (!validAnswer) {
      this.invalidate(
        "questions",
        "The correct answer must be one of the available options."
      );

      break;
    }
  }

  // Keep totalQuestions synchronized with questions
  this.totalQuestions = this.questions.length;
});

// ==========================================
// INDEXES
// ==========================================
quizSchema.index({ userId: 1, documentId: 1 });
quizSchema.index({ userId: 1, createdAt: -1 });

// ==========================================
// MODEL
// ==========================================
const Quiz = mongoose.model("Quiz", quizSchema);

export default Quiz;
