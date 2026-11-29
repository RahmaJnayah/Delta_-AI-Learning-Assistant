import express from "express";
import {
  getAnalyticsOverview,
  getRecommendations,
} from "../controllers/analyticsController.js";
import protect from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/overview", getAnalyticsOverview);
router.get("/recommendations", getRecommendations);

export default router;
