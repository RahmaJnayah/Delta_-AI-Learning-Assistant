import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import User from "../models/User.js";
import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import { logActivity } from "../utils/activityLogger.js";

// Generate JWT token
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "60d",
  });

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
    return true;
  }

  return false;
};

// Admin accounts can be created at signup only when explicitly allowed
// AND the correct secret code is provided.
const resolveSignupRole = (adminCode) => {
  const allowed = String(process.env.ALLOW_ADMIN_SIGNUP).toLowerCase() === "true";
  const secret = process.env.ADMIN_SIGNUP_CODE;

  if (allowed && secret && adminCode && adminCode === secret) {
    return "admin";
  }

  return "user";
};

// @desc Register a new user
// @route POST /api/auth/register
// @access Public
export const register = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const { username, email, password, adminCode } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide username, email and password",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.trim() }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          existingUser.email === email.toLowerCase()
            ? "An account with this email already exists"
            : "This username is already taken",
      });
    }

    if (adminCode && resolveSignupRole(adminCode) !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Invalid admin access code",
      });
    }

    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase(),
      password,
      role: resolveSignupRole(adminCode),
      lastLogin: new Date(),
    });

    logActivity(user._id, "register");

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token: generateToken(user._id),
      user: user.toPublic(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc Login user
// @route POST /api/auth/login
// @access Public
export const login = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact an administrator.",
      });
    }

    user.lastLogin = new Date();
    await user.save();

    logActivity(user._id, "login");

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: generateToken(user._id),
      user: user.toPublic(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get user profile (+ lightweight stats)
// @route GET /api/auth/profile
// @access Private
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const [documents, flashcardSets, quizzes, completedQuizzes] =
      await Promise.all([
        Document.countDocuments({ userId: user._id }),
        Flashcard.countDocuments({ userId: user._id }),
        Quiz.countDocuments({ userId: user._id }),
        Quiz.countDocuments({ userId: user._id, completedAt: { $ne: null } }),
      ]);

    res.status(200).json({
      success: true,
      user: user.toPublic(),
      stats: { documents, flashcardSets, quizzes, completedQuizzes },
    });
  } catch (error) {
    next(error);
  }
};

// @desc Update user profile
// @route PUT /api/auth/profile
// @access Private
export const updateProfile = async (req, res, next) => {
  try {
    const { username, email, profileImage, bio, weeklyGoal } = req.body || {};

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (username !== undefined) {
      const trimmed = String(username).trim();

      if (trimmed.length < 3) {
        return res.status(400).json({
          success: false,
          message: "Username must be at least 3 characters",
        });
      }

      const taken = await User.findOne({
        username: trimmed,
        _id: { $ne: user._id },
      });

      if (taken) {
        return res.status(409).json({
          success: false,
          message: "This username is already taken",
        });
      }

      user.username = trimmed;
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).toLowerCase().trim();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already in use",
        });
      }

      user.email = normalizedEmail;
    }

    if (bio !== undefined) user.bio = String(bio).slice(0, 300);
    if (profileImage !== undefined) user.profileImage = profileImage || null;

    if (weeklyGoal !== undefined) {
      const goal = Number(weeklyGoal);
      if (Number.isInteger(goal) && goal >= 1 && goal <= 7) {
        user.weeklyGoal = goal;
      }
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: user.toPublic(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc Change user password
// @route POST /api/auth/change-password
// @access Private
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide current and new password",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Plain value: the pre-save hook hashes it exactly once
    // (hashing here too would make the password unusable).
    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};
