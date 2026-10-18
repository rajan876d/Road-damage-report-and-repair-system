const SEVERITY = {
  pothole: 1,
  crack: 0.6,
  waterlogging: 0.6,
  zebra_crossing: 0.3,
  traffic_sign: 0.3,
  footpath: 0.3,
  divider: 0.3,
  other: 0.3,
};

const calculateScore = (issue, weights) => {
  const reportCount = Math.min(issue.reportCount / 10, 1);
  const severity = SEVERITY[issue.damageType] ?? 0.3;

  let importance = issue.roadType === "Main" ? 0.5 : 0.2;
  if (issue.nearBusRoute) importance += 0.25;
  if (issue.nearSchoolOrHospital) importance += 0.25;
  importance = Math.min(importance, 1);

  const createdAt = issue.createdAt ? new Date(issue.createdAt).getTime() : Date.now();
  const daysOpen = Math.max(0, (Date.now() - createdAt) / 86400000);
  const age = Math.min(daysOpen / 30, 1);

  const score =
    weights.reportCount * reportCount +
    weights.severity * severity +
    weights.roadImportance * importance +
    weights.age * age;

  return Math.round(score * 100);
};
export default calculateScore;