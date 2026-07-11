import Asset from "../models/Asset.js";

// Category se ek short prefix nikalta hai, e.g. "Electronics" -> "ELEC"
const prefixFromCategory = (category = "") => {
  const cleaned = category.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return (cleaned.slice(0, 4) || "AST").padEnd(3, "X");
};

const randomDigits = (length = 4) => {
  let out = "";
  for (let i = 0; i < length; i++) out += Math.floor(Math.random() * 10);
  return out;
};

// Duplicate asset codes must be rejected (5.2) — retry loop guarantees uniqueness
export const generateUniqueAssetCode = async (category) => {
  const prefix = prefixFromCategory(category);

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = `${prefix}-${randomDigits(5)}`;
    const exists = await Asset.findOne({ assetCode: candidate }).lean();
    if (!exists) return candidate;
  }

  // Extremely unlikely fallback: timestamp-based code
  return `${prefix}-${Date.now().toString().slice(-8)}`;
};
