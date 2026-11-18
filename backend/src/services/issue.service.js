import Issue from "../models/issue.js";
import Weights from "../models/weights.js";
import { calculateScore } from "../../algorithms/weightedSum.js";

const REAPPEAR_DAYS = 90;

const createIssue = async (userId, data) => {
  let issue = await Issue.findOne({
    locationName: data.locationName,
    damageType: data.damageType,
    status: { $in: ["Pending", "In progress"] },
  });

  const weights = await Weights.findOne();
  if (!weights) throw new Error("Weights are not set");

  let merged = false;

  if (issue) {
    issue.reportCount += 1;
    if (!issue.reporters.some((id) => String(id) === String(userId))) {
      issue.reporters.push(userId);
    }
    merged = true;
  } else {
    const now = new Date();
    const reappearAfter = new Date(now.getTime() - REAPPEAR_DAYS * 86400000);
    const fixedIssue = await Issue.findOne({
      locationName: data.locationName,
      damageType: data.damageType,
      status: "Fixed",
      fixedAt: { $gte: reappearAfter, $lte: now },
    }).sort({ fixedAt: -1 });

    issue = new Issue({
      ...data,
      status: "Pending",
      reportCount: 1,
      reporters: [userId],
      ...(fixedIssue && {
        reappeared: true,
        previousIssue: fixedIssue._id,
        reappearCount: (fixedIssue.reappearCount ?? 0) + 1,
      }),
    });
  }

  issue.score = calculateScore(issue, weights);
  issue.priorityScore = issue.score;
  await issue.save();
  return { issue, merged };
};

const getMyReports = async (userId) =>
  Issue.find({ reporters: userId }).sort({ createdAt: -1 }).lean();

const getPriorityList = async () => {
  const issues = await Issue.find({
    status: { $nin: ["Fixed", "Invalid"] },
  })
    .populate({ path: "previousIssue", select: "fixedAt" })
    .lean();
  return issues
    .map((issue) => ({
      ...issue,
      reappeared: issue.reappeared ?? false,
      previousIssue: issue.previousIssue ?? null,
      reappearCount: issue.reappearCount ?? 0,
      score: issue.score ?? issue.priorityScore ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
};

const getCompletedIssues = async () =>
  Issue.find({ status: "Fixed" })
    .sort({ fixedAt: -1, updatedAt: -1 })
    .lean();

const updateIssueStatus = async (
  issueId,
  status,
  rejectionReason = "",
  completionPhoto = "",
) => {
  const allowedStatuses = ["Pending", "In progress", "Fixed", "Invalid"];
  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid issue status");
  }
  if (typeof rejectionReason !== "string" || rejectionReason.length > 500) {
    throw new Error("Rejection reason must be 500 characters or fewer");
  }
  if (typeof completionPhoto !== "string") {
    throw new Error("Completion photo must be a URL");
  }
  if (completionPhoto && !/^https?:\/\/\S+$/i.test(completionPhoto)) {
    throw new Error("Completion photo must be a valid URL");
  }
  if (status === "Fixed" && !completionPhoto) {
    throw new Error("A completion photo is required to mark an issue as fixed");
  }

  const update = {
    status,
    rejectionReason: status === "Invalid" ? rejectionReason.trim() : "",
    completionPhoto: status === "Fixed" ? completionPhoto : "",
  };
  if (status === "Fixed") update.fixedAt = new Date();
  if (status !== "Fixed") update.fixedAt = null;

  const issue = await Issue.findByIdAndUpdate(issueId, update, {
    new: true,
    runValidators: true,
  });
  if (!issue) throw new Error("Issue not found");

  return issue;
};

export default {
  createIssue,
  getCompletedIssues,
  getMyReports,
  getPriorityList,
  updateIssueStatus,
};
