import distanceInMeters from "../src/utils/distance.js";

const MAX_DISTANCE_METERS = 30;
const DAMAGE_SEVERITY_RANK = { small: 0, medium: 1, large: 2 };

export const findDuplicate = (openIssues, newReport) => {
  let best = null;
  let bestDistance = MAX_DISTANCE_METERS;
  for (const issue of openIssues) {
    if (issue.damageType !== newReport.damageType) continue;
    if (!issue.location || !newReport.location) continue;

    const d = distanceInMeters(issue.location, newReport.location);
    if (d <= bestDistance) {
      best = issue;
      bestDistance = d;
    }
  }
  return best;
};

export const mergeDuplicateIssue = (issue, newReport, userId) => {
  issue.reportCount += 1;

  const currentSeverity =
    DAMAGE_SEVERITY_RANK[issue.damageSeverity] === undefined
      ? "medium"
      : issue.damageSeverity;
  const submittedSeverity = newReport.damageSeverity ?? "medium";
  issue.damageSeverity =
    DAMAGE_SEVERITY_RANK[submittedSeverity] >
    DAMAGE_SEVERITY_RANK[currentSeverity]
      ? submittedSeverity
      : currentSeverity;

  if (!issue.reporters.some((id) => String(id) === String(userId))) {
    issue.reporters.push(userId);
  }
};
