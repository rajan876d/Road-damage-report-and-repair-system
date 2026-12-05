import Issue from "../models/issue.js";
import Weights from "../models/weights.js";
import Notification from "../models/notification.js";
import { calculateScore } from "../../algorithms/weightedSum.js";

const REAPPEAR_DAYS = 90;
const DAMAGE_SEVERITY_RANK = { small: 0, medium: 1, large: 2 };

const withCurrentPriority = (issue, weights) => {
  const score = calculateScore(issue, weights);
  const currentIssue = {
    ...issue,
    damageSeverity: issue.damageSeverity ?? "medium",
    score,
  };
  delete currentIssue.priorityScore;
  return currentIssue;
};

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
    const currentSeverity =
      DAMAGE_SEVERITY_RANK[issue.damageSeverity] === undefined
        ? "medium"
        : issue.damageSeverity;
    const submittedSeverity = data.damageSeverity ?? "medium";
    issue.damageSeverity =
      DAMAGE_SEVERITY_RANK[submittedSeverity] >
      DAMAGE_SEVERITY_RANK[currentSeverity]
        ? submittedSeverity
        : currentSeverity;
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
  await issue.save();
  return { issue, merged };
};

const getMyReports = async (userId) => {
  const [reports, weights] = await Promise.all([
    Issue.find({ reporters: userId }).sort({ createdAt: -1 }).lean(),
    Weights.findOne(),
  ]);
  if (!weights) throw new Error("Weights are not set");

  return reports.map((report) => {
    const myFeedback = (report.feedbacks ?? []).find(
      (feedback) => String(feedback.user) === String(userId),
    );
    const { feedbacks, ...safeReport } = withCurrentPriority(report, weights);
    return {
      ...safeReport,
      myFeedback: myFeedback
        ? {
            comment: myFeedback.comment,
            submittedAt: myFeedback.submittedAt,
            updatedAt: myFeedback.updatedAt ?? null,
          }
        : null,
    };
  });
};

const deleteMyReport = async (issueId, userId) => {
  const deletedIssue = await Issue.findOneAndDelete({
    _id: issueId,
    status: "Pending",
    $and: [{ reporters: userId }, { reporters: { $size: 1 } }],
  });

  if (deletedIssue) return { issueDeleted: true };

  const updatedIssue = await Issue.findOneAndUpdate(
    { _id: issueId, status: "Pending", reporters: userId },
    { $pull: { reporters: userId }, $inc: { reportCount: -1 } },
    { new: true },
  );
  if (updatedIssue) return { issueDeleted: false };

  const issue = await Issue.findById(issueId).select("status reporters").lean();
  if (!issue) throw new Error("Issue not found");
  if (issue.status !== "Pending") {
    throw new Error("Only pending reports can be deleted");
  }
  if (!issue.reporters.some((reporterId) => String(reporterId) === String(userId))) {
    throw new Error("You can only delete reports you submitted");
  }

  throw new Error("Unable to delete the report. Please try again.");
};

const getPriorityList = async () => {
  const [issues, weights] = await Promise.all([
    Issue.find({ status: { $nin: ["Fixed", "Invalid"] } })
      .populate({ path: "previousIssue", select: "fixedAt" })
      .populate({ path: "reporters", select: "name email" })
      .lean(),
    Weights.findOne(),
  ]);
  if (!weights) throw new Error("Weights are not set");

  return issues
    .map((issue) => ({
      ...withCurrentPriority(issue, weights),
      reappeared: issue.reappeared ?? false,
      previousIssue: issue.previousIssue ?? null,
      reappearCount: issue.reappearCount ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
};

const getReportedLocations = async () =>
  Issue.find({
    status: { $in: ["Pending", "In progress"] },
  })
    .select("_id locationName damageType otherType damageSeverity status location reportCount createdAt")
    .sort({ updatedAt: -1 })
    .lean();

const getCompletedIssues = async () =>
  Issue.find({ status: "Fixed" })
    .sort({ fixedAt: -1, updatedAt: -1 })
    .populate({ path: "feedbacks.user", select: "name" })
    .populate({ path: "reporters", select: "name email" })
    .lean();

const updateIssueStatus = async (
  issueId,
  status,
  rejectionReason = "",
  completionPhoto = "",
  repairNote = "",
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
  if (typeof repairNote !== "string" || repairNote.length > 1000) {
    throw new Error("Repair note must be 1000 characters or fewer");
  }

  const update = {
    status,
    rejectionReason: status === "Invalid" ? rejectionReason.trim() : "",
    completionPhoto: status === "Fixed" ? completionPhoto : "",
    repairNote: status === "Fixed" ? repairNote.trim() : "",
  };
  if (status === "Fixed") update.fixedAt = new Date();
  if (status !== "Fixed") update.fixedAt = null;

  const issue = await Issue.findByIdAndUpdate(issueId, update, {
    new: true,
    runValidators: true,
  });
  if (!issue) throw new Error("Issue not found");

  if (issue.reporters?.length) {
    let title;
    let message;
    let type = "status";

    if (status === "Invalid") {
      title = "Your report was rejected";
      message =
        rejectionReason.trim() ||
        "Your report was rejected. No reason was provided.";
      type = "rejected";
    } else if (status === "Fixed") {
      title = "Your report was repaired";
      message = repairNote.trim() || "The road damage has been marked as fixed.";
      type = "fixed";
    } else if (status === "In progress") {
      title = "Repair work started";
      message = "Your report is now in progress.";
    } else if (status === "Pending") {
      title = "Report reopened";
      message = "Your report has been moved back to pending.";
    }

    await Notification.insertMany(
      [...new Set(issue.reporters.map((reporterId) => String(reporterId)))].map(
        (reporterId) => ({
          user: reporterId,
          issue: issue._id,
          title,
          message,
          type,
        }),
      ),
    );
  }

  return issue;
};

const submitIssueFeedback = async (issueId, userId, comment) => {
  if (typeof comment !== "string" || !comment.trim() || comment.length > 1000) {
    throw new Error("Feedback must contain a comment of 1000 characters or fewer");
  }

  const existingIssue = await Issue.findOne({
    _id: issueId,
    status: "Fixed",
    reporters: userId,
  });
  if (!existingIssue) {
    const issue = await Issue.findById(issueId).select("status reporters");
    if (!issue) throw new Error("Issue not found");
    throw new Error("Only reporters can review a fixed issue");
  }

  const feedbackIndex = existingIssue.feedbacks.findIndex(
    (entry) => String(entry.user) === String(userId),
  );
  if (feedbackIndex === -1) {
    existingIssue.feedbacks.push({
      user: userId,
      comment: comment.trim(),
      submittedAt: new Date(),
      updatedAt: null,
    });
  } else {
    existingIssue.feedbacks[feedbackIndex].comment = comment.trim();
    existingIssue.feedbacks[feedbackIndex].updatedAt = new Date();
  }

  await existingIssue.save();

  const feedback = existingIssue.feedbacks.find(
    (entry) => String(entry.user) === String(userId),
  );
  return feedback;
};

export default {
  createIssue,
  deleteMyReport,
  getCompletedIssues,
  getMyReports,
  getPriorityList,
  getReportedLocations,
  submitIssueFeedback,
  updateIssueStatus,
};
