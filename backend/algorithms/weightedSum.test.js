import assert from "node:assert/strict";
import test from "node:test";
import { calculateScore } from "./weightedSum.js";

const weights = {
  severity: 1,
  roadImportance: 0,
  reportCount: 0,
  age: 0,
  reappearCount: 0,
};

const issue = {
  damageType: "crack",
  roadType: "Local",
  reportCount: 1,
  createdAt: new Date(),
  reappearCount: 0,
};

test("damage size is the primary severity factor and increases priority", () => {
  const small = calculateScore({ ...issue, damageSeverity: "small" }, weights);
  const medium = calculateScore({ ...issue, damageSeverity: "medium" }, weights);
  const large = calculateScore({ ...issue, damageSeverity: "large" }, weights);

  assert.deepEqual([small, medium, large], [36, 60, 92]);
});

test("reports without a damage size use the medium severity level", () => {
  const defaultScore = calculateScore(issue, weights);
  const mediumScore = calculateScore(
    { ...issue, damageSeverity: "medium" },
    weights,
  );

  assert.equal(defaultScore, mediumScore);
});
