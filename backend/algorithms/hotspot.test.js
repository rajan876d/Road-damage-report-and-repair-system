import assert from "node:assert/strict";
import test from "node:test";
import { detectHotspots } from "./hotspot.js";

const createRequests = (count) =>
  Array.from({ length: count }, (_, index) => ({
    requestType: index % 2 === 0 ? "zebra_crossing" : "traffic_light",
    location: { lat: 27.7172, lng: 85.324 },
  }));

test("detects a hotspot only when a nearby cluster has more than five requests", () => {
  assert.deepEqual(detectHotspots(createRequests(5)), []);

  const [hotspot] = detectHotspots(createRequests(6));
  assert.equal(hotspot.total, 6);
});
