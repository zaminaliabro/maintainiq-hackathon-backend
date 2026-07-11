import Issue from "../models/Issue.js";
import Asset from "../models/Asset.js";
import AssetHistory from "../models/AssetHistory.js";
import { generateUniqueIssueNumber } from "../utils/generateIssueNumber.js";

const logHistory = async ({ assetId, actorId = null, action, relatedIssue = null }) => {
  try {
    await AssetHistory.create({ asset: assetId, actor: actorId, action, relatedIssue });
  } catch (err) {
    console.error("History log error:", err.message);
  }
};

// @route POST /api/issues/public/:assetCode   (NO auth — submitted from the public QR page)
export const reportIssue = async (req, res) => {
  try {
    const { assetCode } = req.params;
    const { description, priority, category, reporterName, reporterContact } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ message: "Issue ki description likhna zaroori hai" });
    }

    const asset = await Asset.findOne({ assetCode });
    if (!asset) {
      return res.status(404).json({ message: "Ye asset code registered nahi hai" });
    }
    if (asset.isRetired) {
      return res.status(400).json({ message: "Retired asset par issue report nahi ki ja sakti" });
    }

    const issueNumber = await generateUniqueIssueNumber();

    // Simple title fallback: first few words of the complaint, admin/technician can edit later
    const title = description.trim().split(/\s+/).slice(0, 8).join(" ");

    const issue = await Issue.create({
      asset: asset._id,
      issueNumber,
      title,
      description: description.trim(),
      category: category || "General",
      priority: priority || "Medium",
      reporterName: reporterName || "",
      reporterContact: reporterContact || "",
    });

    // Business rule 5.1: new issue submitted -> asset status becomes "Issue Reported"
    asset.status = "Issue Reported";
    await asset.save();

    await logHistory({
      assetId: asset._id,
      action: `Issue reported (${issueNumber})`,
      relatedIssue: issue._id,
    });

    res.status(201).json({
      message: "Issue report ho gayi. Team ko notify kar diya gaya hai.",
      issue,
    });
  } catch (err) {
    console.error("Report issue error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route GET /api/issues?asset=&status=   (admin/technician/supervisor)
export const getIssues = async (req, res) => {
  try {
    const { asset, status } = req.query;
    const filter = {};
    if (asset) filter.asset = asset;
    if (status) filter.status = status;

    const issues = await Issue.find(filter)
      .populate("asset", "name assetCode")
      .populate("assignedTechnician", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ issues });
  } catch (err) {
    console.error("Get issues error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};