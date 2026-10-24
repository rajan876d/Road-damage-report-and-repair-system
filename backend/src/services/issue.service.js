import Issue from "../models/issue.js";
import Weights from "../models/weights.js";
import { findDuplicate } from "../../algorithms/Duplicatemerging .js";
import { calculateScore } from "../../algorithms/weightedSum.js";

const createIssue = async (userId, data) => {
  const openIssues = await Issue.find({
    damageType: data.damageType,
    status: { $ne: "Fixed" },
  });

  const duplicate = findDuplicate(openIssues, data);

  const weights = await Weights.findOne();
  if (!weights) throw new Error("Weights are not set");

  let issue;
  let merged = false;

  if (duplicate) {
    issue = duplicate;
    issue.reportCount += 1;
    if (!issue.reporters.some((id) => String(id) === String(userId))) {
      issue.reporters.push(userId);
    }
    merged = true;
  } else {
    issue = new Issue({ ...data, reportCount: 1, reporters: [userId] });
  }

  issue.score = calculateScore(issue, weights);
  issue.priorityScore = issue.score;
  await issue.save();
  return { issue, merged };
};

const getMyReports = async (userId) =>
  Issue.find({ reporters: userId }).sort({ createdAt: -1 }).lean();

const getPriorityList = async () => {
  const issues = await Issue.find({ status: { $ne: "Fixed" } }).lean();
  return issues
    .map((issue) => ({
      ...issue,
      score: issue.score ?? issue.priorityScore ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
};

export default { createIssue, getMyReports, getPriorityList };
