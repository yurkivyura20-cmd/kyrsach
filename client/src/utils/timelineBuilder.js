const EARTH_RADIUS_KM = 6371;
const DEFAULT_AVERAGE_SPEED_KMH = 35;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceKm(pointA, pointB) {
  const lat1 = toRadians(Number(pointA.lat));
  const lng1 = toRadians(Number(pointA.lng));
  const lat2 = toRadians(Number(pointB.lat));
  const lng2 = toRadians(Number(pointB.lng));

  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function estimateTravelTimeMinutes(
  distanceKm,
  speedKmh = DEFAULT_AVERAGE_SPEED_KMH
) {
  if (distanceKm <= 0) return 0;
  return Math.round((distanceKm / speedKmh) * 60);
}

/**
 * Побудова таймлайну по днях у реальному часі на основі поточного порядку точок.
 */
export function buildDailyTimeline(
  orderedPoints,
  startDate,
  endDate,
  maxMinutesPerDay = 480
) {
  if (!orderedPoints || orderedPoints.length === 0) {
    return [];
  }

  let plannedDays = 1;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > 0 && Number.isFinite(diffDays)) {
      plannedDays = diffDays;
    }
  }

  const days = [];
  let currentDayNumber = 1;
  let currentDayMinutes = 0;
  let currentDayItems = [];

  for (let i = 0; i < orderedPoints.length; i++) {
    const point = orderedPoints[i];
    const stayMinutes = Number(point.duration) || 60;

    let legDistanceKm = 0;
    let legTravelMinutes = 0;
    if (i > 0) {
      legDistanceKm = Number(
        haversineDistanceKm(orderedPoints[i - 1], point).toFixed(2)
      );
      legTravelMinutes = estimateTravelTimeMinutes(legDistanceKm);
    }

    const totalStepMinutes = stayMinutes + legTravelMinutes;

    if (
      currentDayItems.length > 0 &&
      currentDayMinutes + totalStepMinutes > maxMinutesPerDay &&
      (currentDayNumber < plannedDays || plannedDays === 1)
    ) {
      days.push({
        dayNumber: currentDayNumber,
        totalMinutes: currentDayMinutes,
        items: currentDayItems,
      });
      currentDayNumber++;
      currentDayMinutes = 0;
      currentDayItems = [];
    }

    currentDayItems.push({
      ...point,
      orderIndex: i + 1,
      legDistanceKm,
      legTravelMinutes,
    });
    currentDayMinutes += totalStepMinutes;
  }

  if (currentDayItems.length > 0) {
    days.push({
      dayNumber: currentDayNumber,
      totalMinutes: currentDayMinutes,
      items: currentDayItems,
    });
  }

  return days;
}
