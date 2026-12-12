const TRIPS_STORAGE_KEY = 'routeoptima_trips_v1';
const DELETED_IDS_KEY = 'routeoptima_deleted_trip_ids_v1';

export function loadLocalTrips() {
  try {
    const raw = window.localStorage.getItem(TRIPS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalTrips(trips) {
  try {
    window.localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
  } catch {
    // Ігноруємо помилки квоти localStorage
  }
}

export function loadDeletedTripIds() {
  try {
    const raw = window.localStorage.getItem(DELETED_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function markTripDeletedLocally(tripId) {
  try {
    const ids = loadDeletedTripIds();
    ids.add(tripId);
    window.localStorage.setItem(DELETED_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    // Ігноруємо помилки localStorage
  }
}

/**
 * Об'єднує локально збережені подорожі з серверними (враховуючи видалені).
 * Якщо сервер перезапустився на Render (ефемерна ФС), локальні подорожі не губляться.
 */
export function mergeTrips(localTrips, serverTrips) {
  const deletedIds = loadDeletedTripIds();
  const safeServer = (Array.isArray(serverTrips) ? serverTrips : []).filter(
    (t) => t && t.id && !deletedIds.has(t.id)
  );

  if (!Array.isArray(localTrips) || localTrips.length === 0) {
    return safeServer;
  }

  const byId = new Map();
  for (const t of safeServer) {
    byId.set(t.id, t);
  }
  for (const t of localTrips) {
    if (!t || !t.id || deletedIds.has(t.id)) continue;
    const existing = byId.get(t.id);
    if (!existing) {
      byId.set(t.id, t);
    } else {
      const localTime = Date.parse(t.updatedAt || t.createdAt || 0) || 0;
      const serverTime = Date.parse(existing.updatedAt || existing.createdAt || 0) || 0;
      byId.set(t.id, localTime >= serverTime ? t : existing);
    }
  }

  // Зберігаємо порядок: спочатку локальні (новіші), потім решта серверних
  const localOrderIds = new Set(localTrips.map((t) => t.id));
  const ordered = [];
  for (const t of localTrips) {
    if (byId.has(t.id)) {
      ordered.push(byId.get(t.id));
      byId.delete(t.id);
    }
  }
  for (const t of byId.values()) {
    if (!localOrderIds.has(t.id)) {
      ordered.push(t);
    }
  }
  return ordered;
}
