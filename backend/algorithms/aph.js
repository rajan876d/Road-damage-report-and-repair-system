export const CRITERIA = ["severity", "roadImportance", "reportCount", "age"];

const RI = { 1: 0, 2: 0, 3: 0.58, 4: 0.9, 5: 1.12 };

export const buildMatrix = (c) => [
  [1, c.severityVsRoad, c.severityVsReports, c.severityVsAge],
  [1 / c.severityVsRoad, 1, c.roadVsReports, c.roadVsAge],
  [1 / c.severityVsReports, 1 / c.roadVsReports, 1, c.reportsVsAge],
  [1 / c.severityVsAge, 1 / c.roadVsAge, 1 / c.reportsVsAge, 1],
];

export const calculateAHP = (matrix) => {
  const n = matrix.length;

  const colTotals = Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) colTotals[j] += matrix[i][j];

  const normalized = matrix.map((row) => row.map((v, j) => v / colTotals[j]));

  const w = normalized.map((row) => row.reduce((a, b) => a + b, 0) / n);

  const lambdaMax =
    matrix
      .map((row, i) => row.reduce((sum, v, j) => sum + v * w[j], 0) / w[i])
      .reduce((a, b) => a + b, 0) / n;
  const CI = (lambdaMax - n) / (n - 1);
  const CR = RI[n] === 0 ? 0 : CI / RI[n];

  return {
    weights: Object.fromEntries(CRITERIA.map((name, i) => [name, w[i]])),
    CR,
    isConsistent: CR < 0.1,
  };
};