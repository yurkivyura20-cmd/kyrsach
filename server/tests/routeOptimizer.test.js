import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineDistance,
  buildDistanceMatrix,
  nearestNeighborTSP,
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
