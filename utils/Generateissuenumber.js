import Issue from "../models/Issue.js";

// e.g. "ISS-38271"
export const generateUniqueIssueNumber = async () => {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = `ISS-${Math.floor(10000 + Math.random() * 90000)}`;
    const exists = await Issue.findOne({ issueNumber: candidate }).lean();
    if (!exists) return candidate;
  }
  return `ISS-${Date.now().toString().slice(-8)}`;
};