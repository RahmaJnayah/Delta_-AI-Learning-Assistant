// Promote an existing account to admin, or create a new admin account.
//
//   npm run make-admin -- user@example.com
//   npm run make-admin -- admin@example.com "StrongPass123" admin
//
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";

dotenv.config();

const [email, password, username] = process.argv.slice(2);

if (!email) {
  console.error('Usage: npm run make-admin -- <email> [password] [username]');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);

  let user = await User.findOne({ email: email.toLowerCase() });

  if (user) {
    user.role = "admin";
    user.isActive = true;
    await user.save();
    console.log(`✔ ${user.email} is now an administrator.`);
  } else {
    if (!password || password.length < 8) {
      console.error("User not found. To create one, provide a password (8+ characters).");
      process.exit(1);
    }

    user = await User.create({
      email: email.toLowerCase(),
      password,
      username: username || email.split("@")[0],
      role: "admin",
    });
    console.log(`✔ Admin account created: ${user.email}`);
  }
} catch (error) {
  console.error("Error:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
