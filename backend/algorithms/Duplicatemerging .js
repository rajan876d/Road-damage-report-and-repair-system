const MAX_DISTANCE_METERS = 30;

export const distanceInMeters = (a, b) => {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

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