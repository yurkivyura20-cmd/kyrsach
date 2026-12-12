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
 * Оцінка часу пересування між точками у хвилинах.
 * @param {number} distanceKm - Відстань у км
 * @param {number} speedKmh - Середня швидкість у км/год
 * @returns {number} Час у хвилинах (округлений до цілого)
 */
export function estimateTravelTimeMinutes(distanceKm, speedKmh = DEFAULT_AVERAGE_SPEED_KMH) {
  if (distanceKm <= 0) return 0;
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

/**
 * Розподіл оптимізованого маршруту по днях подорожі для побудови таймлайну.
 * @param {Array} orderedPoints - Масив точок в оптимальному порядку
 * @param {number[][]} distanceMatrix - Матриця відстаней (опціонально)
 * @param {number} maxMinutesPerDay - Максимальна активність на день у хвилинах (за замовчуванням 480 хв = 8 год)
 * @returns {Array} Масив днів із точками, часом переїзду та сумарними витратами
 */
export function buildDailyTimeline(orderedPoints, startDate, endDate, maxMinutesPerDay = 480) {
  if (!orderedPoints || orderedPoints.length === 0) {
    return [];
  }

  // Визначаємо планову кількість днів із дат (якщо задано)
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

    // Відстань та час переїзду від попередньої точки
    let legDistanceKm = 0;
    let legTravelMinutes = 0;
    if (i > 0) {
      legDistanceKm = Number(haversineDistance(orderedPoints[i - 1], point).toFixed(2));
      legTravelMinutes = estimateTravelTimeMinutes(legDistanceKm);
    }

    const totalStepMinutes = stayMinutes + legTravelMinutes;

    // Якщо поточний день вже має точки і ліміт часу перевищено (і ще можна створювати нові дні)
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
