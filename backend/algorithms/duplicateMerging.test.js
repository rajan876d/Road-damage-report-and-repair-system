import assert from "node:assert/strict";
import test from "node:test";
import {
  findDuplicate,
  mergeDuplicateIssue,
} from "./duplicateMerging.js";

const report = {
  damageType: "pothole",
  damageSeverity: "medium",
  location: { lat: 27.7, lng: 85.3 },
};

test("finds the nearest same-type issue within 30 meters", () => {
  const nearbyIssue = {
    ...report,
    location: { lat: 27.7002, lng: 85.3 },
  };
  const otherDamageIssue = {
    ...nearbyIssue,
    damageType: "crack",
  };

  assert.equal(
    findDuplicate([otherDamageIssue, nearbyIssue], report),
    nearbyIssue,
  );
});

test("does not match issues more than 30 meters away", () => {
  const distantIssue = {
    ...report,
    location: { lat: 27.7003, lng: 85.3 },
  };

  assert.equal(findDuplicate([distantIssue], report), null);
});

test("merges count, reporter, and the higher severity", () => {
  const issue = {
    reportCount: 2,
    damageSeverity: "small",
    reporters: ["existing-user"],
  };

  mergeDuplicateIssue(issue, { damageSeverity: "large" }, "new-user");

  assert.equal(issue.reportCount, 3);
  assert.equal(issue.damageSeverity, "large");
  assert.deepEqual(issue.reporters, ["existing-user", "new-user"]);
});

test("does not add the same reporter twice or lower severity", () => {
  const issue = {
    reportCount: 2,
    damageSeverity: "large",
    reporters: ["existing-user"],
  };

  mergeDuplicateIssue(issue, { damageSeverity: "small" }, "existing-user");

  assert.equal(issue.reportCount, 3);
  assert.equal(issue.damageSeverity, "large");
  assert.deepEqual(issue.reporters, ["existing-user"]);
});
