import mongoose from "mongoose";

// Recommended issue statuses (business rule 5.2)
export const ISSUE_STATUSES = [
  "Reported",
  "Assigned",
  "Inspection Started",
  "Maintenance In Progress",
  "Waiting for Parts",
  "Resolved",
  "Closed",
  "Reopened",
];

const issueSchema = new mongoose.Schema(
  {
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    issueNumber: {
      type: String,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: "General",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: "Reported",
    },

    // Reporter info — captured from the public page, no login required
    reporterName: { type: String, trim: true, default: "" },
    reporterContact: { type: String, trim: true, default: "" },

    assignedTechnician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Maintenance record fields, filled in later by a technician (kept here to avoid a second model for now)
    maintenanceNote: { type: String, trim: true, default: "" },
    partsReplaced: { type: String, trim: true, default: "" },
    maintenanceCost: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Issue", issueSchema);