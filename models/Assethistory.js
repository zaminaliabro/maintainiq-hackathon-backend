import mongoose from "mongoose";

// Permanent, append-only timeline (4.8) — no update/delete routes are exposed for this.
const assetHistorySchema = new mongoose.Schema(
  {
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    action: {
      type: String,
      required: true, // e.g. "Asset Registered", "Status changed to Under Maintenance"
    },
    relatedIssue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.model("AssetHistory", assetHistorySchema);
