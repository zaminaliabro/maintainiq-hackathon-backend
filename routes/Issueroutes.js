import express from "express";
import { reportIssue, getIssues } from "../controllers/issueController.js";
import { protect, authorize } from "../midelvere/auth.js";

const router = express.Router();

// Public — anyone scanning the QR / opening the asset page can submit this
router.post("/public/:assetCode", reportIssue);

// Internal dashboard use (later)
router.get("/", protect, authorize("admin", "technician", "supervisor"), getIssues);

export default router;