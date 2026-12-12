/**
 * Модуль оптимізації маршруту подорожі (Задача комівояжера — TSP)
 *
 * Алгоритм складається з трьох основних етапів:
 * 1. Побудова матриці відстаней D[i][j] між усіма точками за формулою гаверсинуса.
 * 2. Побудова початкового наближеного маршруту жадібним алгоритмом найближчого сусіда (Nearest Neighbor).
 * 3. Локальне покращення маршруту методом 2-opt (усунення перетинів та скорочення довжини шляху).
 */

const EARTH_RADIUS_KM = 6371; // Середній радіус Землі в кілометрах
const DEFAULT_AVERAGE_SPEED_KMH = 35; // Середня швидкість пересування (місто/передмістя), км/год

/**
 * Переведення градусів у радіани: rad = deg * (pi / 180)
 * @param {number} degrees - Кут у градусах
 * @returns {number} Кут у радіанах
 */
export function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Обчислення геодезичної відстані між двома точками на сфері за формулою гаверсинуса.
 * Формула:
 *   a = sin^2(dLat / 2) + cos(lat1) * cos(lat2) * sin^2(dLng / 2)
 *   c = 2 * atan2(sqrt(a), sqrt(1 - a))
 *   d = R * c
 *
 * @param {{ lat: number, lng: number }} pointA - Перша точка
 * @param {{ lat: number, lng: number }} pointB - Друга точка
 * @returns {number} Відстань у кілометрах
 */
export function haversineDistance(pointA, pointB) {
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

/**
 * Оцінка часу пересування між точками у хвилинах з урахуванням дистанції:
 *  - до 50 км: міський/приміський транспорт (~35 км/год)
 *  - 50–300 км: міжміський транспорт (~80 км/год)
 *  - понад 300 км: авіапереліт (~700 км/год + 60 хв на посадку)
 * @param {number} distanceKm - Відстань у км
 * @param {number} speedKmh - Базова швидкість у межах міста, км/год
 * @returns {number} Час у хвилинах (округлений до цілого)
 */
export function estimateTravelTimeMinutes(distanceKm, speedKmh = DEFAULT_AVERAGE_SPEED_KMH) {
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
 * Крок 1: Побудова симетричної матриці відстаней D[i][j] розмірністю N x N.
 * @param {Array<{ lat: number, lng: number }>} points - Масив точок маршруту
 * @returns {number[][]} Матриця відстаней у кілометрах
 */
export function buildDistanceMatrix(points) {
  const n = points.length;
  const matrix = [];

  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 0;
      } else {
        matrix[i][j] = haversineDistance(points[i], points[j]);
      }
    }
  }

  return matrix;
}

/**
 * Підрахунок сумарної довжини відкритого маршруту:
 * L = sum_{k=0}^{n-2} D[order[k]][order[k+1]]
 *
 * @param {number[]} order - Масив індексів точок у порядку відвідування
 * @param {number[][]} distanceMatrix - Матриця відстаней
 * @returns {number} Загальна довжина маршруту в км
 */
export function calculateRouteDistance(order, distanceMatrix) {
  let totalDistance = 0;

  for (let k = 0; k < order.length - 1; k++) {
    const fromIndex = order[k];
    const toIndex = order[k + 1];
    totalDistance += distanceMatrix[fromIndex][toIndex];
  }

  return totalDistance;
}

/**
 * Крок 2: Жадібний алгоритм найближчого сусіда (Nearest Neighbor).
 * Починає з точки startIndex і на кожному кроці обирає найближчу ще не відвідану точку.
 *
 * @param {number[][]} distanceMatrix - Матриця відстаней N x N
 * @param {number} startIndex - Індекс початкової точки (за замовчуванням 0)
 * @returns {number[]} Початковий порядок індексів точок
 */
export function nearestNeighborTSP(distanceMatrix, startIndex = 0) {
  const n = distanceMatrix.length;
  if (n === 0) return [];
  if (n === 1) return [0];

  const visited = new Array(n).fill(false);
  const route = [startIndex];
  visited[startIndex] = true;

  let currentIndex = startIndex;

  // Послідовно додаємо (n - 1) наступних найближчих точок
  for (let step = 1; step < n; step++) {
    let nearestIndex = -1;
    let minDistance = Infinity;

    for (let candidate = 0; candidate < n; candidate++) {
      if (!visited[candidate]) {
        const dist = distanceMatrix[currentIndex][candidate];
        if (dist < minDistance) {
          minDistance = dist;
          nearestIndex = candidate;
        }
      }
    }

    if (nearestIndex !== -1) {
      route.push(nearestIndex);
      visited[nearestIndex] = true;
      currentIndex = nearestIndex;
    }
  }

  return route;
}

/**
 * Допоміжна функція для 2-opt: інвертування підмасиву маршруту на відрізку [i, k].
 * @param {number[]} route - Поточний маршрут
 * @param {number} i - Початковий індекс сегмента
 * @param {number} k - Кінцевий індекс сегмента
 * @returns {number[]} Новий масив з інвертованим сегментом
 */
function twoOptSwap(route, i, k) {
  const newRoute = route.slice();
  let left = i;
  let right = k;

  while (left < right) {
    const temp = newRoute[left];
    newRoute[left] = newRoute[right];
    newRoute[right] = temp;
    left++;
    right--;
  }

  return newRoute;
}

/**
 * Крок 3: Алгоритм локального пошуку 2-opt.
 * Перевіряє всі можливі пари ребер і перевертає сегмент [i..k],
 * якщо це зменшує загальну відстань відкритого маршруту.
 * Повторюється, доки знаходяться покращення.
 *
 * @param {number[]} initialOrder - Початковий порядок відвідування точок
 * @param {number[][]} distanceMatrix - Матриця відстаней
 * @returns {number[]} Оптимізований порядок індексів
 */
export function twoOptImprove(initialOrder, distanceMatrix) {
  const n = initialOrder.length;
  if (n < 3) {
    return initialOrder.slice();
  }

  let bestRoute = initialOrder.slice();
  let bestDistance = calculateRouteDistance(bestRoute, distanceMatrix);
  let improved = true;

  while (improved) {
    improved = false;

    // Фіксуємо початкову точку (i починається з 1), щоб зберегти точку старту подорожі
    for (let i = 1; i < n - 1; i++) {
      for (let k = i + 1; k < n; k++) {
        const candidateRoute = twoOptSwap(bestRoute, i, k);
        const candidateDistance = calculateRouteDistance(candidateRoute, distanceMatrix);

        // Якщо новий маршрут коротший (з урахуванням похибки чисел з рухомою комою)
        if (candidateDistance < bestDistance - 1e-6) {
          bestRoute = candidateRoute;
          bestDistance = candidateDistance;
          improved = true;
        }
      }
    }
  }

  return bestRoute;
}

const MAX_MINUTES_PER_DAY = 24 * 60; // 1440 хв = 24 години

/**
 * Розподіл маршруту по днях подорожі для побудови таймлайну.
 * Гарантує:
 *  - кожен день не перевищує 24 години (1440 хв), якщо окрема точка не довша за 24 год;
 *  - локації розподіляються максимально рівномірно між днями (динамічне програмування).
 *
 * @param {Array} orderedPoints - Масив точок у поточному порядку
 * @param {string} startDate - Дата початку (YYYY-MM-DD)
 * @param {string} endDate - Дата завершення (YYYY-MM-DD)
 * @param {number} maxMinutesPerDay - Максимум хвилин на добу (за замовчуванням 1440 хв)
 * @returns {Array} Масив днів із точками, часом переїзду та сумарною тривалістю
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

  // 1. Попередній розрахунок кроків (тривалість + переїзд від попередньої точки)
  const enrichedPoints = orderedPoints.map((point, i) => {
    const stayMinutes = Math.max(5, Number(point.duration) || 60);
    let legDistanceKm = 0;
    let legTravelMinutes = 0;
    if (i > 0) {
      legDistanceKm = Number(haversineDistance(orderedPoints[i - 1], point).toFixed(2));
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

  // Префіксні суми для O(1) обчислення тривалості будь-якого відрізку [i..j]
  const prefix = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    prefix[i + 1] = prefix[i] + enrichedPoints[i].stepMinutes;
  }
  const totalMinutes = prefix[n];

  // 2. Визначаємо планову кількість днів із дат
  let plannedDays = 1;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays > 0 && Number.isFinite(diffDays)) {
      plannedDays = diffDays;
    }
  }

  // Мінімальна кількість днів, щоб кожен день вкладався у 24 год (1440 хв)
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

  // 3. DP для рівномірного розбиття n точок на targetDays непорожніх днів
  // dp[d][i] = мінімальний штраф для перших i точок за d днів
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

  // Якщо через жорстке обмеження не знайдено розбиття, робимо жадібне з лімітом 24 год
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

  // Відновлення оптимального розбиття по днях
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

/**
 * Головна функція оптимізації маршруту.
 * Повертає оптимізований список точок, метрики економії (до/після) та розклад по днях.
 *
 * @param {Array} points - Вхідний список локацій подорожі
 * @param {{ startDate?: string, endDate?: string }} options - Параметри подорожі
 * @returns {object} Результат оптимізації
 */
export function optimizeRoute(points, options = {}) {
  if (!Array.isArray(points) || points.length === 0) {
    return {
      optimizedPoints: [],
      days: [],
      metrics: {
        beforeDistanceKm: 0,
        afterDistanceKm: 0,
        savedKm: 0,
        savedPercent: 0,
        beforeTravelMinutes: 0,
        afterTravelMinutes: 0,
        savedMinutes: 0,
      },
    };
  }

  if (points.length <= 2) {
    const matrix = buildDistanceMatrix(points);
    const initialOrder = points.map((_, idx) => idx);
    const dist = Number(calculateRouteDistance(initialOrder, matrix).toFixed(2));
    const travelMin = estimateTravelTimeMinutes(dist);

    return {
      optimizedPoints: points,
      days: buildDailyTimeline(points, options.startDate, options.endDate),
      metrics: {
        beforeDistanceKm: dist,
        afterDistanceKm: dist,
        savedKm: 0,
        savedPercent: 0,
        beforeTravelMinutes: travelMin,
        afterTravelMinutes: travelMin,
        savedMinutes: 0,
      },
    };
  }

  // 1. Матриця відстаней D_ij
  const distanceMatrix = buildDistanceMatrix(points);

  // Початковий порядок (як додав користувач): [0, 1, 2, ..., n-1]
  const originalOrder = [];
  for (let i = 0; i < points.length; i++) {
    originalOrder.push(i);
  }
  const beforeDistanceKm = calculateRouteDistance(originalOrder, distanceMatrix);
  const beforeTravelMinutes = estimateTravelTimeMinutes(beforeDistanceKm);

  // 2. Жадібний алгоритм найближчого сусіда
  const nnOrder = nearestNeighborTSP(distanceMatrix, 0);

  // 3. Покращення за допомогою алгоритму 2-opt
  const optimizedOrder = twoOptImprove(nnOrder, distanceMatrix);
  const afterDistanceKm = calculateRouteDistance(optimizedOrder, distanceMatrix);
  const afterTravelMinutes = estimateTravelTimeMinutes(afterDistanceKm);

  // Формуємо масив точок у новому оптимальному порядку
  const optimizedPoints = optimizedOrder.map((idx) => points[idx]);

  // Розрахунок економії
  const savedKm = Math.max(0, beforeDistanceKm - afterDistanceKm);
  const savedMinutes = Math.max(0, beforeTravelMinutes - afterTravelMinutes);
  const savedPercent =
    beforeDistanceKm > 0 ? Math.round((savedKm / beforeDistanceKm) * 100) : 0;

  // Побудова таймлайну по днях
  const days = buildDailyTimeline(optimizedPoints, options.startDate, options.endDate);

  return {
    optimizedPoints,
    days,
    metrics: {
      beforeDistanceKm: Number(beforeDistanceKm.toFixed(2)),
      afterDistanceKm: Number(afterDistanceKm.toFixed(2)),
      savedKm: Number(savedKm.toFixed(2)),
      savedPercent,
      beforeTravelMinutes,
      afterTravelMinutes,
      savedMinutes,
    },
  };
}
