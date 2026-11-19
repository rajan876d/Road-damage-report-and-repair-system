export const haversine = (a, b) => {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const lat1 = toRadians(Number(a.lat));
  const lat2 = toRadians(Number(b.lat));
  const deltaLat = lat2 - lat1;
  const deltaLng = toRadians(Number(b.lng) - Number(a.lng));
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
};

const getCenter = (items) => ({
  lat: items.reduce((sum, item) => sum + Number(item.location.lat), 0) / items.length,
  lng: items.reduce((sum, item) => sum + Number(item.location.lng), 0) / items.length,
});

export const clusterRequests = (requests, radius = 50) => {
  const remaining = [...requests];
  const groups = [];

  while (remaining.length) {
    const seed = remaining.shift();
    let items = [seed];

    let changed = true;
    while (changed) {
      changed = false;
      const center = getCenter(items);
      for (let index = remaining.length - 1; index >= 0; index -= 1) {
        const item = remaining[index];
        if (
          item.requestType === seed.requestType &&
          haversine(center, item.location) <= radius
        ) {
          items.push(remaining.splice(index, 1)[0]);
          changed = true;
        }
      }
    }

    groups.push({
      requestType: seed.requestType,
      center: getCenter(items),
      items,
      count: items.length,
    });
  }

  return groups;
};

export const supportScore = (group) =>
  group.count * 2 +
  (group.items.some((item) => item.nearSchoolOrHospital) ? 3 : 0);
