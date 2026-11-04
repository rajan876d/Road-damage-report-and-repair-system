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

export const calculateScore = (issue, weights) => {
  const severity = SEVERITY[issue.damageType] ?? 0.3;

  let roadImportance = issue.roadType === "Main" ? 0.5 : 0.2;
  if (issue.nearBusRoute) roadImportance += 0.25;
  if (issue.nearSchoolOrHospital) roadImportance += 0.25;
  roadImportance = Math.min(roadImportance, 1);

  const reportCount = Math.min((issue.reportCount ?? 1) / 10, 1);

  const createdAt = issue.createdAt ? new Date(issue.createdAt).getTime() : Date.now();
  const daysOpen = Math.max(0, (Date.now() - createdAt) / 86400000);
  const age = Math.min(daysOpen / 30, 1);

  const score =
    weights.severity * severity +
    weights.roadImportance * roadImportance +
    weights.reportCount * reportCount +
    weights.age * age;

  const reappearanceBonus =
    (issue.reappearCount ?? 0) * (weights.reappearCount ?? 1);

  return Math.min(100, Math.round(score * 100 + reappearanceBonus));
};