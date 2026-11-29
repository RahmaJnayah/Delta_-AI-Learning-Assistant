import mongoose from "mongoose";
import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import Activity, { AI_ACTIVITY_TYPES } from "../models/Activity.js";
import User from "../models/User.js";
import * as geminiService from "../utils/geminiService.js";
import { computeStreaks, dayKey, daysAgo } from "../utils/activityLogger.js";

const RECOMMENDATION_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);

// ============================================================
// Gather everything we know about a learner (shared by both endpoints)
// ============================================================
const buildLearnerProfile = async (userId) => {
  const [documents, flashcardSets, quizzes, activities] = await Promise.all([
    Document.find({ userId }).select("title status createdAt lastAccessed fileSize"),
    Flashcard.find({ userId }).select("documentId cards createdAt"),
    Quiz.find({ userId }).select(
      "documentId title score totalQuestions completedAt createdAt questions userAnswers"
    ),
    Activity.find({ userId, createdAt: { $gte: daysAgo(365) } }).select(
      "type createdAt documentId"
    ),
  ]);

  const completed = quizzes
    .filter((q) => q.completedAt)
    .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));

  // ---------- Per-document performance ----------
  const documentStats = documents.map((doc) => {
    const id = String(doc._id);
    const docQuizzes = completed.filter((q) => String(q.documentId) === id);
    const docSets = flashcardSets.filter((s) => String(s.documentId) === id);
    const cards = docSets.flatMap((s) => s.cards);
    const chats = activities.filter(
      (a) => a.type === "chat_message" && String(a.documentId) === id
    ).length;

    const avgScore = docQuizzes.length
      ? Math.round(
          docQuizzes.reduce((s, q) => s + pct(q.score, q.totalQuestions), 0) /
            docQuizzes.length
        )
      : null;

    const reviewed = cards.filter((c) => c.reviewCount > 0).length;
    const mastered = cards.filter((c) => c.mastered).length;

    // Mastery index: 60% quiz performance + 40% flashcard coverage
    const quizPart = avgScore ?? 0;
    const cardPart = cards.length ? pct(reviewed + mastered, cards.length * 2) : 0;
    const hasData = docQuizzes.length > 0 || cards.length > 0;
    const mastery = hasData
      ? Math.round(
          docQuizzes.length && cards.length
            ? quizPart * 0.6 + cardPart * 0.4
            : docQuizzes.length
              ? quizPart
              : cardPart
        )
      : 0;

    let status = "not_started";
    if (hasData) {
      status = mastery >= 75 ? "strong" : mastery >= 50 ? "progressing" : "needs_work";
    }

    return {
      documentId: doc._id,
      title: doc.title,
      docStatus: doc.status,
      quizzesTaken: docQuizzes.length,
      avgScore,
      lastScore: docQuizzes.length ? pct(docQuizzes.at(-1).score, docQuizzes.at(-1).totalQuestions) : null,
      flashcards: cards.length,
      reviewed,
      mastered,
      chats,
      mastery,
      status,
      lastAccessed: doc.lastAccessed,
    };
  });

  // ---------- Difficulty performance ----------
  const difficulty = {
    easy: { correct: 0, total: 0 },
    medium: { correct: 0, total: 0 },
    hard: { correct: 0, total: 0 },
  };
  const weakQuestions = [];

  completed.forEach((quiz) => {
    const docTitle =
      documents.find((d) => String(d._id) === String(quiz.documentId))?.title ||
      "Document";

    quiz.questions.forEach((question, index) => {
      const level = difficulty[question.difficulty] ? question.difficulty : "medium";
      const answer = quiz.userAnswers.find((a) => a.questionIndex === index);
      difficulty[level].total++;

      if (answer?.isCorrect) {
        difficulty[level].correct++;
      } else {
        weakQuestions.push({
          question: question.question,
          correctAnswer: question.correctAnswer,
          selectedAnswer: answer?.selectedAnswer || null,
          explanation: question.explanation,
          difficulty: level,
          documentId: quiz.documentId,
          documentTitle: docTitle,
          date: quiz.completedAt,
        });
      }
    });
  });

  // ---------- Activity based metrics ----------
  const studyActivities = activities.filter((a) => a.type !== "login");
  const activeDays = new Set(studyActivities.map((a) => dayKey(a.createdAt)));
  const streaks = computeStreaks(activeDays);

  const allCards = flashcardSets.flatMap((s) => s.cards);
  const totalReviews = allCards.reduce((s, c) => s + (c.reviewCount || 0), 0);
  const aiInteractions = activities.filter((a) => AI_ACTIVITY_TYPES.includes(a.type)).length;
  const correctAnswers = completed.reduce((s, q) => s + q.score, 0);

  return {
    documents,
    documentStats,
    flashcardSets,
    allCards,
    quizzes,
    completed,
    activities: studyActivities,
    activeDays,
    streaks,
    difficulty,
    weakQuestions: weakQuestions.sort((a, b) => new Date(b.date) - new Date(a.date)),
    totalReviews,
    aiInteractions,
    correctAnswers,
  };
};

// ============================================================
// Gamification: XP, level & badges
// ============================================================
const computeGamification = (p) => {
  const xp =
    p.documents.length * 20 +
    p.totalReviews * 2 +
    p.completed.length * 30 +
    p.correctAnswers * 5 +
    p.aiInteractions * 3 +
    p.streaks.longest * 10;

  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const currentLevelXp = Math.pow(level - 1, 2) * 50;
  const nextLevelXp = Math.pow(level, 2) * 50;

  const perfectQuiz = p.completed.some((q) => q.score === q.totalQuestions && q.totalQuestions >= 5);
  const mastered = p.allCards.filter((c) => c.mastered).length;

  const badges = [
    { id: "first_upload", name: "First Steps", description: "Upload your first document", icon: "upload", unlocked: p.documents.length >= 1 },
    { id: "librarian", name: "Librarian", description: "Upload 5 documents", icon: "library", unlocked: p.documents.length >= 5 },
    { id: "quiz_taker", name: "Quiz Taker", description: "Complete your first quiz", icon: "clipboard", unlocked: p.completed.length >= 1 },
    { id: "quiz_master", name: "Quiz Master", description: "Complete 10 quizzes", icon: "trophy", unlocked: p.completed.length >= 10 },
    { id: "perfectionist", name: "Perfectionist", description: "Score 100% on a quiz (5+ questions)", icon: "target", unlocked: perfectQuiz },
    { id: "card_shark", name: "Card Shark", description: "Review 50 flashcards", icon: "layers", unlocked: p.totalReviews >= 50 },
    { id: "memory_pro", name: "Memory Pro", description: "Master 25 flashcards", icon: "brain", unlocked: mastered >= 25 },
    { id: "curious_mind", name: "Curious Mind", description: "Have 20 AI interactions", icon: "sparkles", unlocked: p.aiInteractions >= 20 },
    { id: "on_fire", name: "On Fire", description: "Reach a 7-day study streak", icon: "flame", unlocked: p.streaks.longest >= 7 },
  ];

  return {
    xp,
    level,
    currentLevelXp,
    nextLevelXp,
    levelProgress: pct(xp - currentLevelXp, nextLevelXp - currentLevelXp),
    badges,
  };
};

// ============================================================
// @desc   Learning analytics for the current user
// @route  GET /api/analytics/overview
// @access Private
// ============================================================
export const getAnalyticsOverview = async (req, res, next) => {
  try {
    const p = await buildLearnerProfile(req.user._id);

    // Score trend (last 20 completed quizzes)
    const scoreTrend = p.completed.slice(-20).map((q) => ({
      date: q.completedAt,
      label: new Date(q.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      title: q.title,
      score: pct(q.score, q.totalQuestions),
    }));

    // Heatmap: last 16 weeks (112 days), aligned so the grid ends today
    const heatmap = [];
    const counts = {};
    p.activities.forEach((a) => {
      const k = dayKey(a.createdAt);
      counts[k] = (counts[k] || 0) + 1;
    });
    for (let i = 111; i >= 0; i--) {
      const d = daysAgo(i);
      heatmap.push({ date: dayKey(d), weekday: d.getDay(), count: counts[dayKey(d)] || 0 });
    }

    // Activity over the last 30 days, split by category
    const daily = [];
    for (let i = 29; i >= 0; i--) {
      const d = daysAgo(i);
      const k = dayKey(d);
      const dayActs = p.activities.filter((a) => dayKey(a.createdAt) === k);
      daily.push({
        date: k,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        ai: dayActs.filter((a) => AI_ACTIVITY_TYPES.includes(a.type)).length,
        quizzes: dayActs.filter((a) => a.type === "quiz_completed").length,
        flashcards: dayActs.filter((a) => a.type === "flashcard_reviewed").length,
        documents: dayActs.filter((a) => ["document_upload", "document_view"].includes(a.type)).length,
      });
    }

    // Time of day distribution
    const periods = [
      { name: "Morning", range: "6h–12h", from: 6, to: 12, count: 0 },
      { name: "Afternoon", range: "12h–18h", from: 12, to: 18, count: 0 },
      { name: "Evening", range: "18h–24h", from: 18, to: 24, count: 0 },
      { name: "Night", range: "0h–6h", from: 0, to: 6, count: 0 },
    ];
    p.activities.forEach((a) => {
      const h = new Date(a.createdAt).getHours();
      const period = periods.find((x) => h >= x.from && h < x.to);
      if (period) period.count++;
    });

    // Activity mix
    const typeLabels = {
      chat_message: "AI Chat",
      summary_generated: "Summaries",
      concept_explained: "Concepts",
      flashcards_generated: "Flashcard sets",
      quiz_generated: "Quizzes generated",
      quiz_completed: "Quizzes completed",
      flashcard_reviewed: "Card reviews",
      document_upload: "Uploads",
    };
    const activityMix = Object.entries(typeLabels)
      .map(([type, label]) => ({
        type,
        label,
        count: p.activities.filter((a) => a.type === type).length,
      }))
      .filter((x) => x.count > 0);

    const difficultyPerformance = Object.entries(p.difficulty).map(([level, v]) => ({
      level,
      correct: v.correct,
      total: v.total,
      accuracy: pct(v.correct, v.total),
    }));

    const scores = scoreTrend.map((s) => s.score);
    const half = Math.floor(scores.length / 2);
    const firstHalf = scores.slice(0, half);
    const secondHalf = scores.slice(half);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
    const improvement = scores.length >= 4 ? Math.round(avg(secondHalf) - avg(firstHalf)) : null;

    const allScores = p.completed.map((q) => pct(q.score, q.totalQuestions));

    return res.status(200).json({
      success: true,
      data: {
        kpis: {
          studyDays: p.activeDays.size,
          currentStreak: p.streaks.current,
          longestStreak: p.streaks.longest,
          averageScore: allScores.length ? Math.round(avg(allScores)) : 0,
          bestScore: allScores.length ? Math.max(...allScores) : 0,
          quizzesCompleted: p.completed.length,
          totalReviews: p.totalReviews,
          masteredCards: p.allCards.filter((c) => c.mastered).length,
          totalCards: p.allCards.length,
          aiInteractions: p.aiInteractions,
          improvement,
        },
        gamification: computeGamification(p),
        scoreTrend,
        heatmap,
        daily,
        timeOfDay: periods.map(({ name, range, count }) => ({ name, range, count })),
        activityMix,
        difficultyPerformance,
        documentPerformance: p.documentStats.sort((a, b) => b.mastery - a.mastery),
        weakQuestions: p.weakQuestions.slice(0, 8),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// Rule-based recommendations (fallback when Gemini is unavailable)
// ============================================================
const ruleBasedRecommendations = (p) => {
  const recs = [];

  const notStarted = p.documentStats.filter((d) => d.status === "not_started" && d.docStatus === "ready");
  const needsWork = p.documentStats
    .filter((d) => d.status === "needs_work")
    .sort((a, b) => a.mastery - b.mastery);
  const unreviewedSets = p.flashcardSets.filter((s) => s.cards.some((c) => !c.reviewCount));
  const hard = p.difficulty.hard;

  needsWork.slice(0, 2).forEach((d) => {
    recs.push({
      title: `Strengthen "${d.title}"`,
      description: `Your mastery is ${d.mastery}%${d.avgScore !== null ? ` with an average quiz score of ${d.avgScore}%` : ""}. Retake a quiz and review the explanations of your mistakes.`,
      type: "quiz",
      priority: "high",
      documentId: d.documentId,
      actionLabel: "Practice now",
    });
  });

  notStarted.slice(0, 2).forEach((d) => {
    recs.push({
      title: `Start studying "${d.title}"`,
      description: "You uploaded this document but haven't practiced it yet. Generate flashcards to build a solid base.",
      type: "flashcards",
      priority: "medium",
      documentId: d.documentId,
      actionLabel: "Generate flashcards",
    });
  });

  if (unreviewedSets.length) {
    const set = unreviewedSets[0];
    const doc = p.documentStats.find((d) => String(d.documentId) === String(set.documentId));
    recs.push({
      title: "Review your pending flashcards",
      description: `${set.cards.filter((c) => !c.reviewCount).length} cards have never been reviewed. Short daily reviews boost long-term retention.`,
      type: "review",
      priority: "medium",
      documentId: doc?.documentId || null,
      setId: set._id,
      actionLabel: "Review cards",
    });
  }

  if (hard.total >= 3 && pct(hard.correct, hard.total) < 50) {
    recs.push({
      title: "Focus on hard questions",
      description: `You answer ${pct(hard.correct, hard.total)}% of hard questions correctly. Use "Explain a concept" on the topics you missed.`,
      type: "concept",
      priority: "high",
      documentId: p.weakQuestions[0]?.documentId || null,
      actionLabel: "Explain concepts",
    });
  }

  if (p.streaks.current === 0) {
    recs.push({
      title: "Restart your study streak",
      description: "Even 10 minutes today counts. Consistency matters more than long sessions.",
      type: "habit",
      priority: "low",
      documentId: null,
      actionLabel: "Open documents",
    });
  }

  if (p.documents.length === 0) {
    recs.push({
      title: "Upload your first document",
      description: "Add a PDF course or article to unlock AI chat, summaries, flashcards and quizzes.",
      type: "document",
      priority: "high",
      documentId: null,
      actionLabel: "Upload a PDF",
    });
  }

  const strong = p.documentStats.filter((d) => d.status === "strong");
  if (strong.length) {
    recs.push({
      title: `Keep "${strong[0].title}" fresh`,
      description: `Great job — ${strong[0].mastery}% mastery! A quick review every few days prevents forgetting.`,
      type: "review",
      priority: "low",
      documentId: strong[0].documentId,
      actionLabel: "Quick review",
    });
  }

  let insight = "Keep going! Regular practice is the fastest way to master your documents.";
  if (p.documents.length === 0) insight = "Welcome! Upload a document to get personalised recommendations.";
  else if (needsWork.length) insight = `Your priority: "${needsWork[0].title}". Focused practice there will raise your overall mastery fastest.`;
  else if (p.streaks.current >= 3) insight = `You're on a ${p.streaks.current}-day streak — excellent consistency!`;

  return { insight, items: recs.slice(0, 6) };
};

// ============================================================
// @desc   AI-powered personalised recommendations
// @route  GET /api/analytics/recommendations?refresh=true
// @access Private
// ============================================================
export const getRecommendations = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const refresh = req.query.refresh === "true";
    const cache = user.aiRecommendations;

    if (
      !refresh &&
      cache?.generatedAt &&
      Date.now() - new Date(cache.generatedAt).getTime() < RECOMMENDATION_TTL_MS &&
      cache.items?.length
    ) {
      return res.status(200).json({
        success: true,
        cached: true,
        data: {
          insight: cache.insight,
          items: cache.items,
          source: cache.source,
          generatedAt: cache.generatedAt,
        },
      });
    }

    const p = await buildLearnerProfile(req.user._id);
    const fallback = ruleBasedRecommendations(p);

    let result = { ...fallback, source: "rules" };

    // Only call Gemini when there is something meaningful to analyse
    if (p.documents.length > 0 && geminiService.isConfigured()) {
      const profileForAI = {
        streak: p.streaks,
        totalStudyDays: p.activeDays.size,
        difficultyAccuracy: Object.fromEntries(
          Object.entries(p.difficulty).map(([k, v]) => [k, `${pct(v.correct, v.total)}% of ${v.total}`])
        ),
        documents: p.documentStats.map((d) => ({
          id: String(d.documentId),
          title: d.title,
          ready: d.docStatus === "ready",
          mastery: d.mastery,
          status: d.status,
          quizzesTaken: d.quizzesTaken,
          avgQuizScore: d.avgScore,
          flashcards: d.flashcards,
          flashcardsReviewed: d.reviewed,
          chatQuestions: d.chats,
        })),
        recentMistakes: p.weakQuestions.slice(0, 6).map((q) => ({
          document: q.documentTitle,
          question: q.question.slice(0, 160),
          difficulty: q.difficulty,
        })),
      };

      const prompt = `
You are an expert learning coach inside an AI study app.
Analyse this learner profile and produce personalised, actionable study recommendations.

LEARNER PROFILE (JSON):
${JSON.stringify(profileForAI, null, 2)}

Return ONLY valid JSON with this exact structure:
{
  "insight": "One or two encouraging sentences summarising the learner's situation and main priority.",
  "recommendations": [
    {
      "title": "Short action title (max 8 words)",
      "description": "Specific explanation referencing the learner's data (max 35 words).",
      "type": "quiz | flashcards | review | concept | document | habit",
      "priority": "high | medium | low",
      "documentId": "an id from the documents list, or null",
      "actionLabel": "Button label (max 3 words)"
    }
  ]
}

Rules:
- Between 3 and 6 recommendations, sorted by priority.
- Base every recommendation on the data (weak documents, mistakes, unreviewed cards, streak).
- Use documentId values ONLY from the provided list.
- Answer in English.
`;

      try {
        const ai = await geminiService.generateJSON(prompt);
        const validIds = new Set(p.documentStats.map((d) => String(d.documentId)));
        const types = ["quiz", "flashcards", "review", "concept", "document", "habit"];
        const priorities = ["high", "medium", "low"];

        const items = (Array.isArray(ai?.recommendations) ? ai.recommendations : [])
          .filter((r) => r && typeof r.title === "string" && typeof r.description === "string")
          .slice(0, 6)
          .map((r) => ({
            title: r.title.slice(0, 90),
            description: r.description.slice(0, 300),
            type: types.includes(r.type) ? r.type : "review",
            priority: priorities.includes(r.priority) ? r.priority : "medium",
            documentId:
              r.documentId && validIds.has(String(r.documentId))
                ? new mongoose.Types.ObjectId(String(r.documentId))
                : null,
            actionLabel: (r.actionLabel || "Start").slice(0, 24),
          }));

        if (items.length) {
          result = {
            insight: typeof ai.insight === "string" ? ai.insight.slice(0, 400) : fallback.insight,
            items,
            source: "gemini",
          };
        }
      } catch (error) {
        console.error("AI recommendations failed, using rule-based fallback:", error.message);
      }
    }

    user.aiRecommendations = { ...result, generatedAt: new Date() };
    await user.save();

    return res.status(200).json({
      success: true,
      cached: false,
      data: { ...result, generatedAt: user.aiRecommendations.generatedAt },
    });
  } catch (error) {
    next(error);
  }
};
