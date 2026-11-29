import mongoose from "mongoose";
import fs from "fs/promises";
import User from "../models/User.js";
import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";
import Activity, { AI_ACTIVITY_TYPES } from "../models/Activity.js";
import { dayKey, daysAgo } from "../utils/activityLogger.js";
import { resolveUploadPath } from "./documentController.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ============================================================
// @desc   Platform-wide statistics
// @route  GET /api/admin/stats
// @access Admin
// ============================================================
export const getAdminStats = async (req, res, next) => {
  try {
    const since30 = daysAgo(29);
    const since7 = daysAgo(6);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      admins,
      totalDocuments,
      docsByStatus,
      storage,
      totalFlashcardSets,
      cardsAgg,
      totalQuizzes,
      completedQuizzes,
      scoreAgg,
      newUsers30,
      activities30,
      activeUserIds7,
      aiUsage,
      topUsersAgg,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({ role: "admin" }),
      Document.countDocuments(),
      Document.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Document.aggregate([{ $group: { _id: null, total: { $sum: "$fileSize" } } }]),
      Flashcard.countDocuments(),
      Flashcard.aggregate([{ $project: { n: { $size: "$cards" } } }, { $group: { _id: null, total: { $sum: "$n" } } }]),
      Quiz.countDocuments(),
      Quiz.countDocuments({ completedAt: { $ne: null } }),
      Quiz.aggregate([
        { $match: { completedAt: { $ne: null }, totalQuestions: { $gt: 0 } } },
        { $group: { _id: null, avg: { $avg: { $multiply: [{ $divide: ["$score", "$totalQuestions"] }, 100] } } } },
      ]),
      User.find({ createdAt: { $gte: since30 } }).select("createdAt"),
      Activity.find({ createdAt: { $gte: since30 } }).select("type createdAt userId"),
      Activity.distinct("userId", { createdAt: { $gte: since7 } }),
      Activity.aggregate([
        { $match: { type: { $in: AI_ACTIVITY_TYPES } } },
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ]),
      Activity.aggregate([
        { $match: { createdAt: { $gte: since30 }, type: { $ne: "login" } } },
        { $group: { _id: "$userId", actions: { $sum: 1 } } },
        { $sort: { actions: -1 } },
        { $limit: 5 },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { actions: 1, username: "$user.username", email: "$user.email" } },
      ]),
      User.find().sort({ createdAt: -1 }).limit(5).select("username email role createdAt isActive"),
    ]);

    // 30-day growth timeline
    const timeline = [];
    for (let i = 29; i >= 0; i--) {
      const d = daysAgo(i);
      const k = dayKey(d);
      const dayActs = activities30.filter((a) => dayKey(a.createdAt) === k);
      timeline.push({
        date: k,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        newUsers: newUsers30.filter((u) => dayKey(u.createdAt) === k).length,
        activeUsers: new Set(dayActs.map((a) => String(a.userId))).size,
        aiRequests: dayActs.filter((a) => AI_ACTIVITY_TYPES.includes(a.type)).length,
        uploads: dayActs.filter((a) => a.type === "document_upload").length,
      });
    }

    const aiLabels = {
      chat_message: "Chat",
      summary_generated: "Summary",
      concept_explained: "Explain",
      flashcards_generated: "Flashcards",
      quiz_generated: "Quiz",
    };

    const statusMap = Object.fromEntries(docsByStatus.map((s) => [s._id, s.count]));

    return res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          suspended: suspendedUsers,
          admins,
          new30: newUsers30.length,
          weeklyActive: activeUserIds7.length,
        },
        content: {
          documents: totalDocuments,
          documentsReady: statusMap.ready || 0,
          documentsProcessing: statusMap.processing || 0,
          documentsFailed: statusMap.failed || 0,
          storageBytes: storage[0]?.total || 0,
          flashcardSets: totalFlashcardSets,
          flashcards: cardsAgg[0]?.total || 0,
          quizzes: totalQuizzes,
          completedQuizzes,
          averageScore: Math.round(scoreAgg[0]?.avg || 0),
        },
        ai: {
          total: aiUsage.reduce((s, x) => s + x.count, 0),
          last30: activities30.filter((a) => AI_ACTIVITY_TYPES.includes(a.type)).length,
          byType: Object.entries(aiLabels).map(([type, label]) => ({
            type,
            label,
            count: aiUsage.find((x) => x._id === type)?.count || 0,
          })),
        },
        timeline,
        topUsers: topUsersAgg,
        recentUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   List users (search, filter, pagination)
// @route  GET /api/admin/users?search=&role=&status=&page=&limit=
// @access Admin
// ============================================================
export const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const { search, role, status } = req.query;

    const filter = {};
    if (search?.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ username: rx }, { email: rx }];
    }
    if (["user", "admin"].includes(role)) filter.role = role;
    if (status === "active") filter.isActive = true;
    if (status === "suspended") filter.isActive = false;

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("-password -aiRecommendations"),
    ]);

    const ids = users.map((u) => u._id);

    const [docCounts, quizCounts, setCounts] = await Promise.all([
      Document.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", n: { $sum: 1 }, size: { $sum: "$fileSize" } } }]),
      Quiz.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", n: { $sum: 1 } } }]),
      Flashcard.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", n: { $sum: 1 } } }]),
    ]);

    const find = (arr, id) => arr.find((x) => String(x._id) === String(id));

    return res.status(200).json({
      success: true,
      data: users.map((u) => ({
        ...u.toObject(),
        stats: {
          documents: find(docCounts, u._id)?.n || 0,
          storageBytes: find(docCounts, u._id)?.size || 0,
          quizzes: find(quizCounts, u._id)?.n || 0,
          flashcardSets: find(setCounts, u._id)?.n || 0,
        },
      })),
      pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   Update a user's role or status
// @route  PUT /api/admin/users/:id
// @access Admin
// ============================================================
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, isActive } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    if (String(req.user._id) === id && (role === "user" || isActive === false)) {
      return res.status(400).json({
        success: false,
        message: "You cannot demote or suspend your own account",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (role !== undefined) {
      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ success: false, message: "Invalid role" });
      }
      user.role = role;
    }

    if (isActive !== undefined) user.isActive = Boolean(isActive);

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: user.toPublic(),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   Delete a user and all their data
// @route  DELETE /api/admin/users/:id
// @access Admin
// ============================================================
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    if (String(req.user._id) === id) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const documents = await Document.find({ userId: id }).select("filePath");
    await Promise.all(
      documents.map((d) => fs.unlink(resolveUploadPath(d.filePath)).catch(() => {}))
    );

    await Promise.all([
      Document.deleteMany({ userId: id }),
      Flashcard.deleteMany({ userId: id }),
      Quiz.deleteMany({ userId: id }),
      ChatHistory.deleteMany({ userId: id }),
      Activity.deleteMany({ userId: id }),
    ]);

    await user.deleteOne();

    return res.status(200).json({
      success: true,
      message: "User and all associated data deleted",
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   All documents on the platform
// @route  GET /api/admin/documents?search=&status=&page=&limit=
// @access Admin
// ============================================================
export const getAllDocuments = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const { search, status } = req.query;

    const filter = {};
    if (search?.trim()) filter.title = new RegExp(escapeRegex(search.trim()), "i");
    if (["ready", "processing", "failed"].includes(status)) filter.status = status;

    const [total, documents] = await Promise.all([
      Document.countDocuments(filter),
      Document.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("userId", "username email")
        .select("-extractedText -chunks"),
    ]);

    return res.status(200).json({
      success: true,
      data: documents,
      pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   Delete any document (moderation)
// @route  DELETE /api/admin/documents/:id
// @access Admin
// ============================================================
export const deleteAnyDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid document ID" });
    }

    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }

    await fs.unlink(resolveUploadPath(document.filePath)).catch(() => {});

    await Promise.all([
      Flashcard.deleteMany({ documentId: id }),
      Quiz.deleteMany({ documentId: id }),
      ChatHistory.deleteMany({ documentId: id }),
      document.deleteOne(),
    ]);

    return res.status(200).json({ success: true, message: "Document deleted" });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc   Global activity feed
// @route  GET /api/admin/activity?limit=
// @access Admin
// ============================================================
export const getActivityFeed = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

    const activities = await Activity.find({ type: { $ne: "document_view" } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("userId", "username email");

    return res.status(200).json({ success: true, data: activities });
  } catch (error) {
    next(error);
  }
};
