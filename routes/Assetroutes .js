import express from "express";
import {
  createAsset,
  getAssets,
  getAssetById,
  getPublicAsset,
  updateAsset,
  retireAsset,
} from "../controllers/assetController.js";
import { protect, authorize } from "../midelvere/auth.js";

const router = express.Router();

// Public route MUST be defined before "/:id" so "public" isn't treated as an id
router.get("/public/:assetCode", getPublicAsset);

router.post("/", protect, authorize("admin"), createAsset);
router.get(
  "/",
  protect,
  authorize("admin", "technician", "supervisor"),
  getAssets,
);
router.get(
  "/:id",
  protect,
  authorize("admin", "technician", "supervisor"),
  getAssetById,
);
router.patch("/:id", protect, authorize("admin"), updateAsset);
router.patch("/:id/retire", protect, authorize("admin"), retireAsset);

export default router;
