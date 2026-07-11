import Asset, { ASSET_STATUSES } from "../models/Asset.js";
import AssetHistory from "../models/AssetHistory.js";
import { generateUniqueAssetCode } from "../utils/generateAssetCode.js";
import { generatePublicUrl, generateQrDataUrl } from "../utils/qrcode.js";

const logHistory = async ({
  assetId,
  actorId = null,
  action,
  relatedIssue = null,
}) => {
  try {
    await AssetHistory.create({
      asset: assetId,
      actor: actorId,
      action,
      relatedIssue,
    });
  } catch (err) {
    // history logging should never break the main request
    console.error("History log error:", err.message);
  }
};

// @route POST /api/assets   (admin only)
export const createAsset = async (req, res) => {
  try {
    const {
      name,
      category,
      location,
      condition,
      lastServiceDate,
      nextServiceDate,
      model,
      serialNumber,
      purchaseCost,
      notes,
    } = req.body;

    if (!name || !category || !location) {
      return res
        .status(400)
        .json({ message: "Name, category aur location zaroori hain" });
    }

    if (
      nextServiceDate &&
      lastServiceDate &&
      new Date(nextServiceDate) < new Date(lastServiceDate)
    ) {
      return res
        .status(400)
        .json({
          message:
            "Next service date, last service date se pehle nahi ho sakti",
        });
    }

    const assetCode = await generateUniqueAssetCode(category);
    const publicUrl = generatePublicUrl(assetCode);
    const qrCodeDataUrl = await generateQrDataUrl(publicUrl);

    const asset = await Asset.create({
      name,
      assetCode,
      category,
      location,
      condition,
      lastServiceDate: lastServiceDate || null,
      nextServiceDate: nextServiceDate || null,
      model,
      serialNumber,
      purchaseCost,
      notes,
      publicUrl,
      qrCodeDataUrl,
      createdBy: req.user._id,
    });

    await logHistory({
      assetId: asset._id,
      actorId: req.user._id,
      action: `Asset registered (${assetCode})`,
    });

    res.status(201).json({ message: "Asset register ho gaya", asset });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({
          message: "Ye asset code pehle se maujood hai, dobara try karein",
        });
    }
    console.error("Create asset error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route GET /api/assets?search=&category=&location=&status=   (admin/technician)
export const getAssets = async (req, res) => {
  try {
    const { search, category, location, status } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { assetCode: { $regex: search, $options: "i" } },
      ];
    }
    if (category) filter.category = category;
    if (location) filter.location = location;
    if (status) filter.status = status;

    const assets = await Asset.find(filter)
      .populate("assignedTechnician", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ assets });
  } catch (err) {
    console.error("Get assets error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route GET /api/assets/:id   (admin/technician — full internal details)
export const getAssetById = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id).populate(
      "assignedTechnician",
      "name email",
    );
    if (!asset) return res.status(404).json({ message: "Asset nahi mila" });

    const history = await AssetHistory.find({ asset: asset._id })
      .populate("actor", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({ asset, history });
  } catch (err) {
    console.error("Get asset error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route GET /api/assets/public/:assetCode   (NO auth — public QR page)
// Only safe fields are returned here — see Asset.toPublicJSON()
export const getPublicAsset = async (req, res) => {
  try {
    const asset = await Asset.findOne({ assetCode: req.params.assetCode });
    if (!asset) {
      return res
        .status(404)
        .json({ message: "Ye asset code registered nahi hai" });
    }

    const recentHistory = await AssetHistory.find({ asset: asset._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("action createdAt");

    res.status(200).json({
      asset: asset.toPublicJSON(),
      recentActivity: recentHistory,
    });
  } catch (err) {
    console.error("Get public asset error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route PATCH /api/assets/:id   (admin only)
export const updateAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Asset nahi mila" });

    if (asset.isRetired) {
      return res
        .status(400)
        .json({ message: "Retired asset ko edit nahi kiya ja sakta" });
    }

    const editableFields = [
      "name",
      "category",
      "location",
      "condition",
      "lastServiceDate",
      "nextServiceDate",
      "model",
      "serialNumber",
      "purchaseCost",
      "notes",
      "assignedTechnician",
    ];

    const nextServiceDate = req.body.nextServiceDate ?? asset.nextServiceDate;
    const lastServiceDate = req.body.lastServiceDate ?? asset.lastServiceDate;
    if (
      nextServiceDate &&
      lastServiceDate &&
      new Date(nextServiceDate) < new Date(lastServiceDate)
    ) {
      return res
        .status(400)
        .json({
          message:
            "Next service date, last service date se pehle nahi ho sakti",
        });
    }
    if (req.body.purchaseCost !== undefined && req.body.purchaseCost < 0) {
      return res.status(400).json({ message: "Cost negative nahi ho sakti" });
    }

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) asset[field] = req.body[field];
    });

    // Status changes go through their own validated transition (5.1)
    if (req.body.status && req.body.status !== asset.status) {
      if (!ASSET_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      const previousStatus = asset.status;
      asset.status = req.body.status;
      await logHistory({
        assetId: asset._id,
        actorId: req.user._id,
        action: `Status changed: ${previousStatus} → ${req.body.status}`,
      });
    }

    await asset.save();
    // Note: assetCode / publicUrl / QR are never regenerated on edit — QR mapping stays intact
    await logHistory({
      assetId: asset._id,
      actorId: req.user._id,
      action: "Asset details updated",
    });

    res.status(200).json({ message: "Asset update ho gaya", asset });
  } catch (err) {
    console.error("Update asset error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route PATCH /api/assets/:id/retire   (admin only)
export const retireAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Asset nahi mila" });

    asset.status = "Retired";
    asset.isRetired = true;
    await asset.save();

    await logHistory({
      assetId: asset._id,
      actorId: req.user._id,
      action: "Asset retired",
    });

    res.status(200).json({ message: "Asset retire kar diya gaya", asset });
  } catch (err) {
    console.error("Retire asset error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};
