import mongoose from "mongoose";

// Every meaningful learning action is logged here.
// Powers: real study streaks, activity heatmap, learning analytics,
// admin "AI usage" statistics and the recent activity feed.
export const ACTIVITY_TYPES = [
  "login",
  "register",
  "document_upload",
  "document_view",
  "chat_message",
  "summary_generated",
  "concept_explained",
  "flashcards_generated",
  "flashcard_reviewed",
  "quiz_generated",
  "quiz_completed",
];

export const AI_ACTIVITY_TYPES = [
  "chat_message",
  "summary_generated",
  "concept_explained",
  "flashcards_generated",
  "quiz_generated",
];

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },

    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
    },

    // Free-form details (title, score, count, ...)
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

activitySchema.index({ userId: 1, createdAt: -1 });
activitySchema.index({ type: 1, createdAt: -1 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
