import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import Activity from "../models/Activity.js";
import { computeStreaks, dayKey, daysAgo } from "../utils/activityLogger.js";

// @desc Get user learning statistics
// @route GET /api/progress/dashboard
// @access Private
export const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      totalDocuments,
      totalFlashcardSets,
      totalQuizzes,
      flashcardSets,
      completedQuizzesList,
      recentDocuments,
      recentQuizzes,
      activities,
      recentFeed,
    ] = await Promise.all([
      Document.countDocuments({ userId }),
      Flashcard.countDocuments({ userId }),
      Quiz.countDocuments({ userId }),
      Flashcard.find({ userId }).select("cards.reviewCount cards.isStarred cards.mastered"),
      Quiz.find({ userId, completedAt: { $ne: null } }).select("score totalQuestions completedAt"),
      Document.find({ userId })
        .sort({ lastAccessed: -1 })
        .limit(5)
        .select("title fileName lastAccessed status fileSize"),
      Quiz.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("documentId", "title")
        .select("title score totalQuestions completedAt createdAt documentId"),
      Activity.find({ userId, type: { $ne: "login" }, createdAt: { $gte: daysAgo(365) } })
        .select("createdAt"),
      Activity.find({ userId, type: { $nin: ["login", "document_view"] } })
        .sort({ createdAt: -1 })
        .limit(8)
        .select("type meta createdAt documentId"),
    ]);

    let totalFlashcards = 0;
    let reviewedFlashcards = 0;
    let starredFlashcards = 0;
    let masteredFlashcards = 0;

    flashcardSets.forEach((set) => {
      totalFlashcards += set.cards.length;
      set.cards.forEach((card) => {
        if (card.reviewCount > 0) reviewedFlashcards++;
        if (card.isStarred) starredFlashcards++;
        if (card.mastered) masteredFlashcards++;
      });
    });

    // Average score as a PERCENTAGE (score is stored as a raw count)
    const averageScore =
      completedQuizzesList.length > 0
        ? Math.round(
            completedQuizzesList.reduce(
              (sum, quiz) => sum + (quiz.score / (quiz.totalQuestions || 1)) * 100,
              0
            ) / completedQuizzesList.length
          )
        : 0;

    // Real study streak from the activity log
    const activeDays = new Set(activities.map((a) => dayKey(a.createdAt)));
    const { current: studyStreak, longest: longestStreak } = computeStreaks(activeDays);

    // Last 7 days activity (for the mini chart)
    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const date = daysAgo(i);
      const key = dayKey(date);
      weekly.push({
        date: key,
        label: date.toLocaleDateString("en-US", { weekday: "short" }),
        count: activities.filter((a) => dayKey(a.createdAt) === key).length,
      });
    }

    const activeDaysThisWeek = weekly.filter((d) => d.count > 0).length;

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalDocuments,
          totalFlashcardSets,
          totalFlashcards,
          reviewedFlashcards,
          starredFlashcards,
          masteredFlashcards,
          totalQuizzes,
          completedQuizzes: completedQuizzesList.length,
          averageScore,
          studyStreak,
          longestStreak,
          activeDaysThisWeek,
          weeklyGoal: req.user.weeklyGoal || 5,
        },
        weekly,
        recentActivity: {
          documents: recentDocuments,
          quizzes: recentQuizzes,
          feed: recentFeed,
        },
      },
    });
  } catch (error) {
    console.error("Get dashboard error:", error);
    next(error);
  }
};
