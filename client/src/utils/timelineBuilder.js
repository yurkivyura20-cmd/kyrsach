const EARTH_RADIUS_KM = 6371;
const DEFAULT_AVERAGE_SPEED_KMH = 35;
const MAX_MINUTES_PER_DAY = 24 * 60; // 1440 хв = 24 години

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
  if (distanceKm > 300) {
    return 60 + Math.round((distanceKm / 700) * 60);
  }
  if (distanceKm > 50) {
    return Math.round((distanceKm / 80) * 60);
  }
  return Math.round((distanceKm / speedKmh) * 60);
}

/**
 * Рівномірна побудова таймлайну по днях у реальному часі.
 * Кожен день вкладається в 24 години (1440 хв), а локації рівномірно розподіляються між днями.
 */
export function buildDailyTimeline(
  orderedPoints,
  startDate,
  endDate,
  maxMinutesPerDay = MAX_MINUTES_PER_DAY
) {
  if (!orderedPoints || orderedPoints.length === 0) {
    return [];
  }

  const n = orderedPoints.length;

  const enrichedPoints = orderedPoints.map((point, i) => {
    const stayMinutes = Math.max(5, Number(point.duration) || 60);
    let legDistanceKm = 0;
    let legTravelMinutes = 0;
    if (i > 0) {
      legDistanceKm = Number(
        haversineDistanceKm(orderedPoints[i - 1], point).toFixed(2)
      );
      legTravelMinutes = estimateTravelTimeMinutes(legDistanceKm);
    }
    return {
      ...point,
      orderIndex: i + 1,
      legDistanceKm,
      legTravelMinutes,
      stepMinutes: stayMinutes + legTravelMinutes,
    };
  });

  const prefix = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    prefix[i + 1] = prefix[i] + enrichedPoints[i].stepMinutes;
  }
  const totalMinutes = prefix[n];

  let plannedDays = 1;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > 0 && Number.isFinite(diffDays)) {
      plannedDays = diffDays;
    }
  }

  let minDaysForCap = 1;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const step = enrichedPoints[i].stepMinutes;
    if (acc > 0 && acc + step > maxMinutesPerDay) {
      minDaysForCap++;
      acc = step;
    } else {
      acc += step;
    }
  }

  const targetDays = Math.min(n, Math.max(plannedDays, minDaysForCap));
  const idealDayMinutes = totalMinutes / targetDays;

  const INF = Number.POSITIVE_INFINITY;
  const dp = Array.from({ length: targetDays + 1 }, () => new Array(n + 1).fill(INF));
  const split = Array.from({ length: targetDays + 1 }, () => new Array(n + 1).fill(0));
  dp[0][0] = 0;

  for (let d = 1; d <= targetDays; d++) {
    for (let i = d; i <= n - (targetDays - d); i++) {
      for (let prev = d - 1; prev <= i - 1; prev++) {
        if (dp[d - 1][prev] === INF) continue;
        const daySum = prefix[i] - prefix[prev];
        const isSingleOversized = i - prev === 1 && daySum > maxMinutesPerDay;
        if (daySum > maxMinutesPerDay && !isSingleOversized) continue;

        const diff = daySum - idealDayMinutes;
        const cost = dp[d - 1][prev] + diff * diff;
        if (cost < dp[d][i]) {
          dp[d][i] = cost;
          split[d][i] = prev;
        }
      }
    }
  }

  if (dp[targetDays][n] === INF) {
    const fallbackDays = [];
    let currentItems = [];
    let currentMin = 0;
    let dayNum = 1;
    for (const item of enrichedPoints) {
      if (currentItems.length > 0 && currentMin + item.stepMinutes > maxMinutesPerDay) {
        fallbackDays.push({
          dayNumber: dayNum++,
          totalMinutes: currentMin,
          items: currentItems.map(({ stepMinutes, ...rest }) => rest),
        });
        currentItems = [];
        currentMin = 0;
      }
      currentItems.push(item);
      currentMin += item.stepMinutes;
    }
    if (currentItems.length > 0) {
      fallbackDays.push({
        dayNumber: dayNum,
        totalMinutes: currentMin,
        items: currentItems.map(({ stepMinutes, ...rest }) => rest),
      });
    }
    return fallbackDays;
  }

  const boundaries = new Array(targetDays + 1);
  boundaries[targetDays] = n;
  for (let d = targetDays; d >= 1; d--) {
    boundaries[d - 1] = split[d][boundaries[d]];
  }

  const days = [];
  for (let d = 1; d <= targetDays; d++) {
    const startIdx = boundaries[d - 1];
    const endIdx = boundaries[d];
    const slice = enrichedPoints.slice(startIdx, endIdx);
    const dayMinutes = slice.reduce((sum, item) => sum + item.stepMinutes, 0);
    days.push({
      dayNumber: d,
      totalMinutes: dayMinutes,
      items: slice.map(({ stepMinutes, ...rest }) => rest),
    });
  }

  return days;
}
