/**
 * Сервіс інтелектуального пошуку локацій та визначних місць (POI)
 * Використовує безкоштовні API OpenStreetMap:
 *  - Nominatim API для геокодування міста/запиту
 *  - Overpass API для пошуку музеїв, парків, ресторанів та готелів у радіусі міста
 *    з автоматичною класифікацією категорій.
 */

const discoveryCache = new Map();
const USER_AGENT = 'RouteOptimaTravelPlanner/1.0 (coursework-project)';

/**
 * Автоматичне визначення категорії локації на основі тегів OpenStreetMap
 */
function classifyOsmTags(tags = {}) {
  if (
    tags.tourism === 'hotel' ||
    tags.tourism === 'hostel' ||
    tags.tourism === 'guest_house' ||
    tags.tourism === 'apartment'
  ) {
    return { category: 'готель', duration: 60, cost: 2200, label: 'Готель / Проживання' };
  }

  if (
    tags.amenity === 'restaurant' ||
    tags.amenity === 'cafe' ||
    tags.amenity === 'pub' ||
    tags.amenity === 'fast_food'
  ) {
    return { category: 'їжа', duration: 75, cost: 550, label: 'Заклад харчування' };
  }

  if (
    tags.leisure === 'park' ||
    tags.leisure === 'garden' ||
    tags.leisure === 'nature_reserve' ||
    tags.tourism === 'viewpoint' ||
    tags.natural === 'peak' ||
    tags.natural === 'water' ||
    tags.natural === 'beach'
  ) {
    return { category: 'природа', duration: 90, cost: 0, label: 'Природа / Парк / Огляд' };
  }

  // Музеї, галереї, замки, пам'ятки
  return { category: 'музей', duration: 90, cost: 300, label: 'Музей / Памʼятка' };
}

/**
 * Вибір найбільш зрозумілої назви (пріоритет: українська -> англійська -> локальна)
 */
function pickReadableName(tags = {}) {
  return tags['name:uk'] || tags['name:en'] || tags['int_name'] || tags.name || null;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Пошук міста та автоматичний підбір визначних місць у ньому
 */
export async function discoverPlacesByQuery(rawQuery) {
  const query = (rawQuery || '').trim();
  if (!query) {
    return { center: null, placeLabel: '', items: [] };
  }

  const cacheKey = query.toLowerCase();
  if (discoveryCache.has(cacheKey)) {
    return discoveryCache.get(cacheKey);
  }

  // 1. Геокодування запиту через Nominatim
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=uk,en&addressdetails=1&q=${encodeURIComponent(
    query
  )}`;
  const nomResults = await fetchJsonWithTimeout(
    nomUrl,
    { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
    6000
  );

  if (!Array.isArray(nomResults) || nomResults.length === 0) {
    return { center: null, placeLabel: '', items: [] };
  }

  const primary = nomResults[0];
  const center = {
    lat: parseFloat(primary.lat),
    lng: parseFloat(primary.lon),
  };
  const cityShortName = primary.display_name.split(',')[0].trim();
  const isCountryOrLargeRegion =
    primary.addresstype === 'country' ||
    (primary.class === 'boundary' && primary.type === 'administrative' && !primary.address?.city && !primary.address?.town);

  let targetCenter = center;
  let targetLabelName = cityShortName;

  if (isCountryOrLargeRegion && primary.address?.country_code) {
    try {
      const cityRows = await fetchJsonWithTimeout(
        `https://nominatim.openstreetmap.org/search?format=json&featuretype=city&limit=1&accept-language=uk,en&countrycodes=${encodeURIComponent(
          primary.address.country_code
        )}`,
        { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
        4000
      );
      if (Array.isArray(cityRows) && cityRows.length > 0) {
        targetCenter = {
          lat: parseFloat(cityRows[0].lat),
          lng: parseFloat(cityRows[0].lon),
        };
        targetLabelName = `${cityRows[0].display_name.split(',')[0].trim()}, ${cityShortName}`;
      }
    } catch {
      // ignore and use primary center
    }
  }

  // 2. Запит до Overpass API (тільки node для високої швидкості) для підбору туристичних локацій
  let discoveredItems = [];
  try {
    const overpassQuery = `
      [out:json][timeout:8];
      (
        node["tourism"~"museum|attraction|gallery|viewpoint|hotel"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["historic"~"castle|monument"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["leisure"="park"]["name"](around:10000,${targetCenter.lat},${targetCenter.lng});
        node["amenity"~"restaurant|cafe"]["name"](around:6000,${targetCenter.lat},${targetCenter.lng});
      );
      out 120;
    `;

    const overpassData = await fetchJsonWithTimeout(
      'https://overpass-api.de/api/interpreter',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': USER_AGENT,
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      },
      8500
    );

    const elements = overpassData?.elements || [];
    const seenNames = new Set();
    const categoryBuckets = { музей: [], природа: [], їжа: [], готель: [] };

    for (const el of elements) {
      const tags = el.tags || {};
      const name = pickReadableName(tags);
      if (!name || seenNames.has(name.toLowerCase())) continue;

      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat === undefined || lng === undefined) continue;

      seenNames.add(name.toLowerCase());
      const meta = classifyOsmTags(tags);

      if (categoryBuckets[meta.category].length < 10) {
        categoryBuckets[meta.category].push({
          id: `osm-${el.type}-${el.id}`,
          name,
          city: targetLabelName,
          category: meta.category,
          lat: Number(lat),
          lng: Number(lng),
          duration: meta.duration,
          cost: meta.cost,
          description: `${meta.label} · ${targetLabelName} (OpenStreetMap)`,
        });
      }
    }

    // Чергуємо категорії, щоб користувач одразу бачив різноманітні місця
    const maxLen = Math.max(
      categoryBuckets['музей'].length,
      categoryBuckets['природа'].length,
      categoryBuckets['їжа'].length,
      categoryBuckets['готель'].length
    );
    for (let i = 0; i < maxLen; i++) {
      for (const cat of ['музей', 'природа', 'їжа', 'готель']) {
        if (categoryBuckets[cat][i]) {
          discoveredItems.push(categoryBuckets[cat][i]);
        }
      }
    }
  } catch {
    // Пошук по місту або цілій країні через Nominatim з обмеженням по boundingbox (viewbox + bounded=1)
    const bbox = primary.boundingbox; // [southLat, northLat, westLng, eastLng]
    const viewboxParam =
      Array.isArray(bbox) && bbox.length === 4
        ? `&viewbox=${bbox[2]},${bbox[1]},${bbox[3]},${bbox[0]}&bounded=1`
        : '';

    const catQueries = [
      { q: 'museum', category: 'музей', duration: 90, cost: 350, label: 'Музей / Памʼятка' },
      { q: 'castle', category: 'музей', duration: 90, cost: 300, label: 'Історична памʼятка' },
      { q: 'park', category: 'природа', duration: 90, cost: 0, label: 'Природа / Парк' },
      { q: 'restaurant', category: 'їжа', duration: 75, cost: 550, label: 'Заклад харчування' },
      { q: 'cafe', category: 'їжа', duration: 50, cost: 250, label: 'Кавʼярня' },
      { q: 'hotel', category: 'готель', duration: 60, cost: 2200, label: 'Готель' },
    ];
    const fallbackResults = await Promise.allSettled(
      catQueries.map((cq) =>
        fetchJsonWithTimeout(
          `https://nominatim.openstreetmap.org/search?format=json&limit=15&accept-language=uk,en${viewboxParam}&q=${encodeURIComponent(
            viewboxParam ? cq.q : `${cq.q} ${cityShortName}`
          )}`,
          { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
          6000
        ).then((rows) => ({ cq, rows }))
      )
    );
    const seenFallback = new Set();
    const fallbackBuckets = { музей: [], природа: [], їжа: [], готель: [] };
    for (const res of fallbackResults) {
      if (res.status !== 'fulfilled') continue;
      const { cq, rows } = res.value;
      for (const item of rows || []) {
        const shortTitle = item.display_name.split(',')[0].trim();
        if (!shortTitle || seenFallback.has(shortTitle.toLowerCase())) continue;
        seenFallback.add(shortTitle.toLowerCase());
        fallbackBuckets[cq.category].push({
          id: `nom-${item.place_id}`,
          name: shortTitle,
          city: item.display_name.split(',').slice(1, 2).join('').trim() || cityShortName,
          category: cq.category,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          duration: cq.duration,
          cost: cq.cost,
          description: `${cq.label} · ${item.display_name.split(',').slice(1, 3).join(',').trim() || cityShortName}`,
        });
      }
    }
    const maxFbLen = Math.max(
      fallbackBuckets['музей'].length,
      fallbackBuckets['природа'].length,
      fallbackBuckets['їжа'].length,
      fallbackBuckets['готель'].length
    );
    for (let i = 0; i < maxFbLen; i++) {
      for (const cat of ['музей', 'природа', 'їжа', 'готель']) {
        if (fallbackBuckets[cat][i]) {
          discoveredItems.push(fallbackBuckets[cat][i]);
        }
      }
    }
  }

  // Якщо Overpass повернув мало елементів, додаємо першу точку Nominatim
  if (discoveredItems.length === 0) {
    discoveredItems.push({
      id: `nom-${primary.place_id}`,
      name: cityShortName,
      city: cityShortName,
      category: 'музей',
      lat: center.lat,
      lng: center.lng,
      duration: 90,
      cost: 0,
      description: primary.display_name,
    });
  }

  const payload = {
    center: targetCenter,
    placeLabel: primary.display_name,
    items: discoveredItems,
  };

  discoveryCache.set(cacheKey, payload);
  return payload;
}
