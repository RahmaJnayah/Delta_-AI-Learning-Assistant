import express from "express";
import {
  getAdminStats,
  getUsers,
  updateUser,
  deleteUser,
  getAllDocuments,
  deleteAnyDocument,
  getActivityFeed,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

// Every admin route requires an authenticated admin
router.use(protect, authorize("admin"));

router.get("/stats", getAdminStats);
router.get("/activity", getActivityFeed);

router.get("/users", getUsers);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.get("/documents", getAllDocuments);
router.delete("/documents/:id", deleteAnyDocument);

export default router;
