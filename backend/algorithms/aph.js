// ALGORITHM 1: AHP (Analytic Hierarchy Process)
// Job: find the weights from pairwise comparisons.
// Runs ONE TIME (seed script). The result is saved in the Weights model.

// Order of the criteria = order of matrix rows and columns.
// These names are the same as the Weights model and weightedSum.js.
export const CRITERIA = ["severity", "roadImportance", "reportCount", "age"];

// Fixed table values (Random Index) for the consistency check.
const RI = { 1: 0, 2: 0, 3: 0.58, 4: 0.9, 5: 1.12 };

// Step 1 + 2: turn the 6 comparison numbers (scale 1 to 9) into the 4x4 matrix.
export const buildMatrix = (c) => [
  [1, c.severityVsRoad, c.severityVsReports, c.severityVsAge],
  [1 / c.severityVsRoad, 1, c.roadVsReports, c.roadVsAge],
  [1 / c.severityVsReports, 1 / c.roadVsReports, 1, c.reportsVsAge],
  [1 / c.severityVsAge, 1 / c.roadVsAge, 1 / c.reportsVsAge, 1],
];

export const calculateAHP = (matrix) => {
  const n = matrix.length;

  // Step 3: add each column
  const colTotals = Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) colTotals[j] += matrix[i][j];

  // Step 4: divide each number by its column total (normalize)
  const normalized = matrix.map((row) => row.map((v, j) => v / colTotals[j]));

  // Step 5: average of each row = the weight
  const w = normalized.map((row) => row.reduce((a, b) => a + b, 0) / n);

  // Step 6: consistency check
  const lambdaMax =
    matrix
      .map((row, i) => row.reduce((sum, v, j) => sum + v * w[j], 0) / w[i])
      .reduce((a, b) => a + b, 0) / n;
  const CI = (lambdaMax - n) / (n - 1);
  const CR = RI[n] === 0 ? 0 : CI / RI[n];

  return {
    weights: Object.fromEntries(CRITERIA.map((name, i) => [name, w[i]])),
    CR,
    isConsistent: CR < 0.1, // false = change your comparisons
  };
};