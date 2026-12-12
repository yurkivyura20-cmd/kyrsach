import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineDistance,
  buildDistanceMatrix,
  nearestNeighborTSP,
  buildDailyTimeline,
  optimizeRoute,
} from '../services/routeOptimizer.js';

test('haversineDistance returns 0 for identical coordinates', () => {
  const p = { lat: 49.8419, lng: 24.0315 };
  assert.equal(haversineDistance(p, p), 0);
});

test('haversineDistance computes approximate distance between Lviv and Kyiv', () => {
  const lviv = { lat: 49.8397, lng: 24.0297 };
  const kyiv = { lat: 50.4501, lng: 30.5234 };
  const dist = haversineDistance(lviv, kyiv);
  assert.ok(dist > 450 && dist < 490, `Expected ~468 km, got ${dist}`);
});

test('buildDistanceMatrix builds symmetric N x N matrix with 0 diagonal', () => {
  const points = [
    { lat: 49.84, lng: 24.03 },
    { lat: 49.85, lng: 24.04 },
    { lat: 49.86, lng: 24.05 },
  ];
  const matrix = buildDistanceMatrix(points);
  assert.equal(matrix.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.equal(matrix[i][i], 0);
    for (let j = 0; j < 3; j++) {
      assert.equal(matrix[i][j], matrix[j][i]);
    }
  }
});

test('nearestNeighborTSP visits every point exactly once', () => {
  const points = [
    { lat: 49.84, lng: 24.03 },
    { lat: 49.90, lng: 24.10 },
    { lat: 49.845, lng: 24.035 },
  ];
  const matrix = buildDistanceMatrix(points);
  const order = nearestNeighborTSP(matrix, 0);
  assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2]);
});

test('optimizeRoute shortens or preserves distance and builds daily timeline', () => {
  const points = [
    { id: '1', name: 'A', lat: 49.840, lng: 24.020, duration: 60 },
    { id: '2', name: 'B', lat: 49.880, lng: 24.080, duration: 60 },
    { id: '3', name: 'C', lat: 49.842, lng: 24.022, duration: 60 },
    { id: '4', name: 'D', lat: 49.878, lng: 24.078, duration: 60 },
  ];
  const result = optimizeRoute(points, {
    startDate: '2026-06-01',
    endDate: '2026-06-02',
  });

  assert.equal(result.optimizedPoints.length, 4);
  assert.ok(result.metrics.afterDistanceKm <= result.metrics.beforeDistanceKm);
  assert.ok(result.metrics.savedKm >= 0);
  assert.ok(result.days.length >= 1);
});

test('optimizeRoute handles empty input safely', () => {
  const result = optimizeRoute([]);
  assert.deepEqual(result.optimizedPoints, []);
  assert.deepEqual(result.days, []);
  assert.equal(result.metrics.beforeDistanceKm, 0);
});

test('buildDailyTimeline distributes locations evenly and never exceeds 24 hours per day', () => {
  // 10 локацій по 5 годин (300 хв) = 50 годин загалом на 2 планові дні
  const points = Array.from({ length: 10 }, (_, idx) => ({
    id: `p-${idx}`,
    name: `Point ${idx}`,
    lat: 49.84 + idx * 0.001,
    lng: 24.03 + idx * 0.001,
    duration: 300,
  }));

  const days = buildDailyTimeline(points, '2026-06-01', '2026-06-02');
  assert.ok(days.length >= 3, `Expected >= 3 days for 50h total, got ${days.length}`);
  for (const day of days) {
    assert.ok(day.totalMinutes <= 1440, `Day ${day.dayNumber} exceeded 24h: ${day.totalMinutes} min`);
  }
});

test('buildDailyTimeline balances 6 equal locations evenly across 2 days (3 + 3)', () => {
  const points = Array.from({ length: 6 }, (_, idx) => ({
    id: `eq-${idx}`,
    name: `Equal ${idx}`,
    lat: 49.84,
    lng: 24.03,
    duration: 180,
  }));

  const days = buildDailyTimeline(points, '2026-06-01', '2026-06-02');
  assert.equal(days.length, 2);
  assert.equal(days[0].items.length, 3);
  assert.equal(days[1].items.length, 3);
});

test('buildDailyTimeline handles long-distance intercity/flight leg within 24h', () => {
  const points = [
    { id: 'ua', name: 'Lviv', lat: 49.84, lng: 24.03, duration: 90 },
    { id: 'no', name: 'Tertnes Kina Restaurant', lat: 60.456, lng: 5.295, duration: 95 },
  ];
  const days = buildDailyTimeline(points, '2026-06-01', '2026-06-02');
  for (const day of days) {
    assert.ok(day.totalMinutes <= 1440, `Expected <= 1440 min, got ${day.totalMinutes}`);
  }
});
