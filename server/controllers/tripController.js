import { readTrips, writeTrips, readPopularLocations } from '../services/storageService.js';
import { optimizeRoute } from '../services/routeOptimizer.js';
import { discoverPlacesByQuery } from '../services/placeDiscoveryService.js';

/**
 * GET /api/trips — Отримати всі подорожі
 */
export async function getTrips(req, res) {
  try {
    const trips = await readTrips();
    res.json(trips);
  } catch (error) {
    res.status(500).json({ message: 'Помилка читання подорожей', error: error.message });
  }
}

/**
 * GET /api/trips/:id — Отримати конкретну подорож
 */
export async function getTripById(req, res) {
  try {
    const trips = await readTrips();
    const trip = trips.find((t) => t.id === req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Подорож не знайдено' });
    }
    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: 'Помилка отримання подорожі', error: error.message });
  }
}

/**
 * POST /api/trips — Створити нову подорож
 */
export async function createTrip(req, res) {
  try {
    const { name, startDate, endDate, budgetLimit, locations } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Назва подорожі є обовʼязковою' });
    }

    const trips = await readTrips();
    const now = new Date().toISOString();
    const newTrip = {
      id: `trip-${Date.now()}`,
      name: name.trim(),
      startDate: startDate || '',
      endDate: endDate || '',
      budgetLimit: Number(budgetLimit) || 0,
      locations: Array.isArray(locations) ? locations : [],
      createdAt: now,
      updatedAt: now,
    };

    trips.unshift(newTrip);
    await writeTrips(trips);
    res.status(201).json(newTrip);
  } catch (error) {
    res.status(500).json({ message: 'Помилка створення подорожі', error: error.message });
  }
}

/**
 * PUT /api/trips/:id — Оновити подорож (метадані або список точок)
 */
export async function updateTrip(req, res) {
  try {
    const trips = await readTrips();
    const index = trips.findIndex((t) => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ message: 'Подорож не знайдено' });
    }

    const existing = trips[index];
    const updatedTrip = {
      ...existing,
      name: req.body.name !== undefined ? String(req.body.name).trim() : existing.name,
      startDate: req.body.startDate !== undefined ? req.body.startDate : existing.startDate,
      endDate: req.body.endDate !== undefined ? req.body.endDate : existing.endDate,
      budgetLimit:
        req.body.budgetLimit !== undefined ? Number(req.body.budgetLimit) || 0 : existing.budgetLimit,
      locations: Array.isArray(req.body.locations) ? req.body.locations : existing.locations,
      updatedAt: new Date().toISOString(),
    };

    trips[index] = updatedTrip;
    await writeTrips(trips);
    res.json(updatedTrip);
  } catch (error) {
    res.status(500).json({ message: 'Помилка оновлення подорожі', error: error.message });
  }
}

/**
 * DELETE /api/trips/:id — Видалити подорож
 */
export async function deleteTrip(req, res) {
  try {
    const trips = await readTrips();
    const filtered = trips.filter((t) => t.id !== req.params.id);
    if (filtered.length === trips.length) {
      return res.status(404).json({ message: 'Подорож не знайдено' });
    }

    await writeTrips(filtered);
    res.json({ message: 'Подорож видалено', id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: 'Помилка видалення подорожі', error: error.message });
  }
}

/**
 * POST /api/trips/optimize — Оптимізувати маршрут (TSP: Nearest Neighbor + 2-opt)
 */
export async function optimizeTripRoute(req, res) {
  try {
    const { locations, startDate, endDate } = req.body;
    if (!Array.isArray(locations)) {
      return res.status(400).json({ message: 'Поле locations повинно бути масивом' });
    }

    const result = optimizeRoute(locations, { startDate, endDate });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Помилка оптимізації маршруту', error: error.message });
  }
}

/**
 * GET /api/locations — Отримати каталог популярних місць
 */
export async function getPopularLocations(req, res) {
  try {
    const locations = await readPopularLocations();
    res.json(locations);
  } catch (error) {
    res.status(500).json({ message: 'Помилка читання каталогу локацій', error: error.message });
  }
}

/**
 * GET /api/locations/discover?q=... — Інтелектуальний пошук місць у місті (Nominatim + Overpass)
 */
export async function discoverLocations(req, res) {
  try {
    const query = req.query.q;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: 'Введіть назву міста або локації для пошуку' });
    }
    const result = await discoverPlacesByQuery(String(query));
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Помилка пошуку локацій на карті', error: error.message });
  }
}
