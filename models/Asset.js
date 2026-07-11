import mongoose from "mongoose";

// Recommended asset statuses (business rule 5.1)
export const ASSET_STATUSES = [
  "Operational",
  "Issue Reported",
  "Under Inspection",
  "Under Maintenance",
  "Out of Service",
  "Retired",
];

const assetSchema = new mongoose.Schema(
  {
    // Public / safe fields — ok to show on public QR page
    name: {
      type: String,
      required: true,
      trim: true,
    },
    assetCode: {
      type: String,
      required: true,
      unique: true, // duplicate asset codes must be rejected (5.2)
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    condition: {
      type: String,
      enum: ["Good", "Fair", "Poor", "Critical"],
      default: "Good",
    },
    status: {
      type: String,
      enum: ASSET_STATUSES,
      default: "Operational",
    },
    lastServiceDate: {
      type: Date,
      default: null,
    },
    nextServiceDate: {
      type: Date,
      default: null,
    },

    // Internal / private fields — must NEVER be sent to the public asset page
    model: { type: String, trim: true, default: "" },
    serialNumber: { type: String, trim: true, default: "" },
    purchaseCost: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, default: "" },

    assignedTechnician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // QR / public access
    publicUrl: { type: String, required: true },
    qrCodeDataUrl: { type: String, required: true }, // base64 PNG data URL

    isRetired: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Fields that are safe to expose on the public asset page (4.4)
assetSchema.methods.toPublicJSON = function () {
  return {
    id: this._id,
    name: this.name,
    assetCode: this.assetCode,
    category: this.category,
    location: this.location,
    condition: this.condition,
    status: this.status,
    lastServiceDate: this.lastServiceDate,
    nextServiceDate: this.nextServiceDate,
    isRetired: this.isRetired,
  };
};

export default mongoose.model("Asset", assetSchema);
