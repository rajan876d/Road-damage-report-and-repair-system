// ALGORITHM 3: Duplicate Merging
// Job: find out if a new report is the same problem as an open issue.
// Duplicate = same damage type + pin within 30 meters + not fixed.
// No database here. The service gets the open issues and passes them in.

const MAX_DISTANCE_METERS = 30;

// Haversine formula: distance in meters between two map points.
export const distanceInMeters = (a, b) => {
  const R = 6371000; // earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// openIssues = open issues of the same damageType (the service finds them).
// Returns the closest issue inside 30 meters, or null if no duplicate.
export const findDuplicate = (openIssues, newReport) => {
  let best = null;
  let bestDistance = MAX_DISTANCE_METERS;
  for (const issue of openIssues) {
    const d = distanceInMeters(issue.location, newReport.location);
    if (d <= bestDistance) {
      best = issue;
      bestDistance = d;
    }
  }
  return best;
};