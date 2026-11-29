
import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import connectDB from "./config/db.js";
import User from "./models/User.js";

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not defined in .env");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not defined in .env");
  process.exit(1);
}

const startServer = async () => {
  try {
    await connectDB();

    // Optional: promote the account defined by ADMIN_EMAIL to administrator
    if (process.env.ADMIN_EMAIL) {
      const admin = await User.findOneAndUpdate(
        { email: process.env.ADMIN_EMAIL.toLowerCase() },
        { $set: { role: "admin", isActive: true } },
        { new: true }
      );
      if (admin) console.log(`Administrator: ${admin.email}`);
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
