import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: [3, "Username must be at least 3 characters long"],
    },

    email: {
      type: String,
      required: [true, "Please provide an email"],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([.+-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        "Please provide a valid email",
      ],
    },

    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false,
    },

    profileImage: {
      type: String,
      default: null,
    },

    bio: {
      type: String,
      default: "",
      maxlength: 300,
      trim: true,
    },

    // Role-based access control
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      index: true,
    },

    // Admins can suspend accounts
    isActive: {
      type: Boolean,
      default: true,
    },

    lastLogin: {
      type: Date,
      default: null,
    },

    // Weekly learning goal (number of study sessions / active days)
    weeklyGoal: {
      type: Number,
      default: 5,
      min: 1,
      max: 7,
    },

    // Cached AI recommendations (avoid calling Gemini on every visit)
    aiRecommendations: {
      generatedAt: { type: Date, default: null },
      items: { type: Array, default: [] },
      source: { type: String, default: null },
      insight: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (only when it was changed)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Public shape returned to the client
userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    _id: this._id,
    username: this.username,
    name: this.username,
    email: this.email,
    role: this.role,
    bio: this.bio,
    profileImage: this.profileImage,
    weeklyGoal: this.weeklyGoal,
    isActive: this.isActive,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const User = mongoose.model("User", userSchema);

export default User;
