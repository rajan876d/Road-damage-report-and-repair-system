import { haversine } from "./requestCluster.js";

const getCenter = (items) => ({
  lat: items.reduce((sum, item) => sum + Number(item.location.lat), 0) / items.length,
  lng: items.reduce((sum, item) => sum + Number(item.location.lng), 0) / items.length,
});

export const detectHotspots = (
  requests,
  radius = 200,
  minTypes = 2,
  minTotal = 3,
) => {
  const remaining = [...requests];
  const hotspots = [];

  while (remaining.length) {
    const seed = remaining.shift();
    let items = [seed];

    let changed = true;
    while (changed) {
      changed = false;
      const center = getCenter(items);
      for (let index = remaining.length - 1; index >= 0; index -= 1) {
        const item = remaining[index];
        if (haversine(center, item.location) <= radius) {
          items.push(remaining.splice(index, 1)[0]);
          changed = true;
        }
      }
    }

    const types = [...new Set(items.map((item) => item.requestType))];
    if (types.length >= minTypes || items.length >= minTotal) {
      hotspots.push({
        center: getCenter(items),
        radius,
        types,
        total: items.length,
        items,
      });
    }
  }

  return hotspots.sort((a, b) => b.total - a.total);
};
