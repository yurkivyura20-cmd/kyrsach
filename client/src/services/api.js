const API_BASE = '/api';

async function handleResponse(res) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Помилка запиту: ${res.status}`);
  }
  return res.json();
}

export async function fetchTrips() {
  const res = await fetch(`${API_BASE}/trips`, { cache: 'no-store' });
  return handleResponse(res);
}

export async function createTrip(tripData) {
  const res = await fetch(`${API_BASE}/trips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tripData),
  });
  return handleResponse(res);
}

export async function updateTrip(id, tripData) {
  const res = await fetch(`${API_BASE}/trips/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tripData),
  });
  return handleResponse(res);
}

export async function deleteTrip(id) {
  const res = await fetch(`${API_BASE}/trips/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}

export async function optimizeTripRoute(locations, startDate, endDate) {
  const res = await fetch(`${API_BASE}/trips/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ locations, startDate, endDate }),
  });
  return handleResponse(res);
}

export async function fetchPopularLocations() {
  const res = await fetch(`${API_BASE}/locations`);
  return handleResponse(res);
}

/**
 * Інтелектуальний пошук місць у місті (Nominatim + Overpass API через бекенд)
 * Автоматично визначає категорії (музей, природа, їжа, готель)
 */
export async function discoverLocations(query) {
  const res = await fetch(`${API_BASE}/locations/discover?q=${encodeURIComponent(query.trim())}`);
  return handleResponse(res);
}

/**
 * Пошук локацій через безкоштовний Nominatim OpenStreetMap API
 */
export async function searchNominatim(query) {
  if (!query || !query.trim()) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=uk&q=${encodeURIComponent(
    query.trim()
  )}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error('Не вдалося виконати пошук на OpenStreetMap');
  }
  const data = await res.json();
  return data.map((item) => ({
    id: `osm-${item.place_id}`,
    name: item.display_name.split(',')[0],
    fullAddress: item.display_name,
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
  }));
}

/**
 * Отримання геометрії маршруту по дорогах через безкоштовний OSRM API
 * (з безпечним fallback на прямі відрізки, якщо сервіс недоступний)
 */
export async function fetchOsrmRouteGeometry(points) {
  if (!points || points.length < 2) return [];
  const fallback = points.map((p) => [Number(p.lat), Number(p.lng)]);

  try {
    const coords = points.map((p) => `${Number(p.lng)},${Number(p.lat)}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const data = await res.json();
    const geometry = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(geometry) || geometry.length === 0) return fallback;

    // GeoJSON повертає [lng, lat], а Leaflet очікує [lat, lng]
    return geometry.map(([lng, lat]) => [lat, lng]);
  } catch {
    return fallback;
  }
}
