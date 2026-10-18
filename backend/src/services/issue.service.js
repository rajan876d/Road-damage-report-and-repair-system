import Issue from "../models/issue.js";
import Weights from "../models/weights.js";
import distanceInMeters from "../utils/distance.js";
import calculateScore from "../utils/scoring.js";

const createIssue = async (userId, data) => {
  const openIssues = await Issue.find({
    damageType: data.damageType,
    ...(data.damageType === "other" && data.otherType
      ? { otherType: data.otherType }
      : {}),
    status: { $ne: "Fixed" },
    "location.lat": { $exists: true, $type: "number" },
    "location.lng": { $exists: true, $type: "number" },
  });

  const nearestIssue = openIssues
    .map((issue) => ({
      issue,
      distance: distanceInMeters(issue.location, data.location),
    }))
    .filter(({ distance }) => distance <= 50)
    .sort((a, b) => a.distance - b.distance)[0]?.issue;

  const weights = await Weights.findOne();
  if (!weights) throw new Error("Weights are not set");

  if (nearestIssue) {
    if (nearestIssue.reporters.some((id) => String(id) === String(userId))) {
      throw new Error("You already reported this damage");
    }

    nearestIssue.reporters.push(userId);
    nearestIssue.reportCount += 1;
    nearestIssue.priorityScore = calculateScore(nearestIssue, weights);
    await nearestIssue.save();
    return { issue: nearestIssue, merged: true };
  }

  const issue = new Issue({ ...data, reporters: [userId] });
  issue.priorityScore = calculateScore(issue, weights);
  await issue.save();
  return { issue, merged: false };
};

const getMyReports = async (userId) =>
  Issue.find({ reporters: userId }).sort({ createdAt: -1 }).lean();

const getPriorityList = async () => {
  const weights = await Weights.findOne();
  if (!weights) throw new Error("Weights are not set");

  const issues = await Issue.find({ status: { $ne: "Fixed" } }).lean();
  const list = issues.map((issue) => ({
    ...issue,
    priorityScore: calculateScore(issue, weights),
  }));

  list.sort((a, b) => b.priorityScore - a.priorityScore);
  return list;
};

export default { createIssue, getMyReports, getPriorityList };
